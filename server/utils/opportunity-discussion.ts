import { canModerate } from '#shared/campus-roles';
import { opportunities, notifyOpportunity } from './opportunity-store';
import { projectSocialDb, publicProject } from './project-social';

type CommentCatalog = 'projects' | 'events';

export function discussionTables(catalog: CommentCatalog) {
  const events = catalog === 'events';
  return { comments: events ? 'campus_event_comments' : 'campus_project_comments',
    reports: events ? 'campus_event_reports' : 'campus_project_reports', scope: events ? 'event_id' : 'project_id' };
}

function requirePublication(catalog: CommentCatalog, id: string) {
  if (catalog === 'projects') return publicProject(id);
  const event = opportunities('events').find(item => item.id === id && !item.hidden && !item.demo &&
    !['Черновик', 'На модерации', 'Отклонена', 'Архив'].includes(item.status ?? ''));
  if (!event) throw createError({ statusCode: 404, statusMessage: 'Event not found' });
  return event;
}

export function discussionHandler(catalog: CommentCatalog, method: 'get' | 'post' | 'patch') {
  return defineEventHandler(async event => {
    const id = getRouterParam(event, 'id') || '';
    const publication = requirePublication(catalog, id);
    const db = projectSocialDb();
    const { comments, reports, scope } = discussionTables(catalog);
    if (method === 'get') {
      const account = currentAccount(event);
      const after = Number(getQuery(event).after ?? 0);
      if (!Number.isSafeInteger(after) || after < 0) throw createError({ statusCode: 400, statusMessage: 'Invalid cursor' });
      const rows = db.prepare(`
        SELECT c.id, c.author_id AS authorId, json_extract(a.profile,'$.avatar') AS avatar,
          a.name, c.body, c.created_at AS createdAt, c.edited_at AS editedAt,
          p.id AS replyId, CASE WHEN p.deleted_at IS NULL AND pa.blocked=0 THEN substr(p.body,1,160) END AS replyBody,
          CASE WHEN p.deleted_at IS NULL AND pa.blocked=0 THEN pa.name END AS replyName
        FROM ${comments} c JOIN accounts a ON a.id=c.author_id
        LEFT JOIN ${comments} p ON p.id=c.parent_id LEFT JOIN accounts pa ON pa.id=p.author_id
        WHERE c.${scope}=? AND c.deleted_at IS NULL AND a.blocked=0 AND c.id>? ORDER BY c.id LIMIT 51
      `).all(id, after);
      const total = db.prepare(`SELECT count(*) AS total FROM ${comments} c JOIN accounts a ON a.id=c.author_id
        WHERE c.${scope}=? AND c.deleted_at IS NULL AND a.blocked=0`).get(id);
      const liked = catalog === 'projects' && !!account && !!db.prepare('SELECT 1 FROM campus_project_likes WHERE project_id=? AND account_id=?').get(id, account.id);
      return { comments: rows.slice(0, 50), count: Number(total?.total), more: rows.length > 50, liked,
        canModerate: !!account && (canModerate(account.role) || account.id === publication.owner) };
    }

    const account = requireCampusAccount(event);
    const input = await readBody(event);
    const body = typeof input?.body === 'string' ? input.body.trim() : '';
    const now = new Date().toISOString();
    if (method === 'post') {
      requireCampusWriting(account.id);
      const key = input?.requestId;
      if (!body || body.length > 2000 || typeof key !== 'string' || !/^[a-zA-Z0-9-]{8,80}$/.test(key)) {
        throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
      }
      const existing = db.prepare(`SELECT id FROM ${comments} WHERE ${scope}=? AND author_id=? AND request_id=?`).get(id, account.id, key);
      if (existing) return existing;
      const parent = input?.parentId ?? null;
      const reply = parent === null ? undefined : Number.isSafeInteger(parent) && db.prepare(`
        SELECT c.author_id FROM ${comments} c JOIN accounts a ON a.id=c.author_id
        WHERE c.id=? AND c.${scope}=? AND c.deleted_at IS NULL AND a.blocked=0
      `).get(parent, id);
      if (parent !== null && !reply) throw createError({ statusCode: 404, statusMessage: 'Comment to reply to not found' });
      const recent = db.prepare(`SELECT count(*) AS total FROM ${comments} WHERE author_id=? AND created_at>=?`)
        .get(account.id, new Date(Date.now() - 60_000).toISOString());
      if (Number(recent?.total) >= 5) throw createError({ statusCode: 429, statusMessage: 'Too many comments' });
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = db.prepare(`INSERT INTO ${comments}(${scope},author_id,body,created_at,request_id,parent_id) VALUES(?,?,?,?,?,?)`)
          .run(id, account.id, body, now, key, parent);
        const commentId = Number(result.lastInsertRowid);
        const recipients = new Set([publication.owner, reply ? Number(reply.author_id) : undefined]);
        for (const recipient of recipients) {
          if (recipient && recipient !== account.id) notifyOpportunity(recipient, account.name + ' · комментарий к «' + publication.title + '»', catalog, id, 'comment-' + commentId, account.id);
        }
        db.exec('COMMIT');
        return { id: commentId };
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }

    const commentId = input?.id;
    const comment = Number.isSafeInteger(commentId) && db.prepare(
      `SELECT author_id FROM ${comments} WHERE id=? AND ${scope}=? AND deleted_at IS NULL`,
    ).get(commentId, id);
    if (!comment) throw createError({ statusCode: 404, statusMessage: 'Comment not found' });
    const own = account.id === Number(comment.author_id);
    if (input.action === 'report') {
      const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
      if (own || !reason || reason.length > 500) throw createError({ statusCode: 400, statusMessage: 'Invalid report' });
      db.prepare(`INSERT OR IGNORE INTO ${reports}(comment_id,reporter_id,reason,created_at) VALUES(?,?,?,?)`).run(commentId, account.id, reason, now);
    } else if (input.action === 'edit' && own) {
      requireCampusWriting(account.id);
      if (!body || body.length > 2000) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
      db.prepare(`UPDATE ${comments} SET body=?, edited_at=? WHERE id=?`).run(body, now, commentId);
    } else if (input.action === 'delete' && (own || canModerate(account.role) || account.id === publication.owner)) {
      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(`UPDATE ${comments} SET deleted_at=? WHERE id=?`).run(now, commentId);
        db.prepare(`UPDATE ${reports} SET resolved_at=? WHERE comment_id=?`).run(now, commentId);
        if (!own) recordCampusModeration(account.id, catalog === 'events' ? 'event_comment_delete' : 'project_comment_delete', 'comment', commentId, id);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    } else throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
    return { ok: true };
  });
}
