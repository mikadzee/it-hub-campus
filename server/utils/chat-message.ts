import { createError } from 'h3';
import type { SQLInputValue } from 'node:sqlite';
import { campusDb } from './campus-db';

export type MessageScope = { chatId: number } | { slug: string; city: string };

export function chatMessageQuery(scope: MessageScope) {
  const direct = 'chatId' in scope;
  const table = direct ? 'chat_messages' : 'community_messages';
  const filter = direct ? 'm.chat_id = ?' : 'm.slug = ? AND m.city = ?';
  const parameters = direct ? [scope.chatId] : [scope.slug, scope.city];
  const db = campusDb();
  const select = `
    SELECT m.id, m.body, ${direct ? 'm.kind' : "'text'"} AS kind, m.author_id AS authorId,
      m.created_at AS createdAt, m.edited_at AS editedAt, m.deleted AS deleted,
      a.name AS author, a.moderator, json_extract(a.profile, '$.avatar') AS avatar,
      q.id AS quoteId, q.author_id AS quoteAuthorId, qa.name AS quoteAuthor,
      CASE WHEN q.deleted = 0 AND qa.blocked = 0 THEN substr(q.body, 1, 180) ELSE '' END AS quoteBody,
      ${direct ? 'q.kind' : "'text'"} AS quoteKind,
      (q.deleted = 1 OR qa.blocked = 1) AS quoteDeleted
    FROM ${table} m JOIN accounts a ON a.id = m.author_id
    LEFT JOIN ${table} q ON q.id = m.reply_to
    LEFT JOIN accounts qa ON qa.id = q.author_id
    WHERE ${filter} ${direct ? '' : 'AND a.blocked = 0'}
  `;
  function read(suffix: string, ...args: SQLInputValue[]) {
    return db.prepare(select + suffix).all(...parameters, ...args).map(row => {
      return {
        id: Number(row.id), body: String(row.body), kind: String(row.kind), authorId: Number(row.authorId),
        createdAt: String(row.createdAt), editedAt: row.editedAt ? String(row.editedAt) : null,
        author: String(row.author), avatar: String(row.avatar ?? ''), moderator: Number(row.moderator),
        deleted: Boolean(row.deleted),
        replyTo: row.quoteId ? { id: Number(row.quoteId), authorId: Number(row.quoteAuthorId), author: String(row.quoteAuthor),
          body: String(row.quoteBody), kind: String(row.quoteKind), deleted: Boolean(row.quoteDeleted) } : null,
      };
    });
  }
  return {
    list(before: number, limit: number) { return read(' AND m.id < ? ORDER BY m.id DESC LIMIT ?', before, limit); },
    one(id: number) { return read(' AND m.id = ?', id)[0]; },
    retry(accountId: number, key: string) { return read(' AND m.author_id = ? AND m.request_id = ?', accountId, key)[0]; },
    revision() {
      return Number(db.prepare(`SELECT coalesce(sum(m.revision), 0) AS value FROM ${table} m WHERE ${filter}`)
        .get(...parameters)?.value);
    },
    reply(value: unknown) {
      if (value === undefined || value === null) return null;
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
        throw createError({ statusCode: 400, statusMessage: 'Invalid reply target' });
      }
      const original = this.one(value);
      if (!original || original.deleted) throw createError({ statusCode: 404, statusMessage: 'Reply target unavailable' });
      return value;
    },
    change(id: number, accountId: number, body: string | null) {
      const message = this.one(id);
      if (!message || message.authorId !== accountId || message.deleted) {
        throw createError({ statusCode: 404, statusMessage: 'Message unavailable' });
      }
      if (body !== null && message.kind === 'sticker') throw createError({ statusCode: 400, statusMessage: 'Sticker cannot be edited' });
      if (body === message.body) return message;
      db.exec('BEGIN IMMEDIATE');
      try {
        if (body === null) {
          db.prepare(`UPDATE ${table} SET body = '', deleted = 1, reply_to = NULL, revision = revision + 1 WHERE id = ?`).run(id);
          if (direct) db.prepare('DELETE FROM chat_photos WHERE message_id = ?').run(id);
        } else {
          db.prepare(`UPDATE ${table} SET body = ?, edited_at = ?, revision = revision + 1 WHERE id = ?`)
            .run(body, new Date().toISOString(), id);
        }
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return this.one(id);
    },
  };
}

export function changeChatMessage(scope: MessageScope, accountId: number, input: { id?: unknown; action?: unknown; body?: unknown } | null) {
  const id = input?.id;
  if (!input || typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 || (input.action !== 'edit' && input.action !== 'delete')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid message action' });
  }
  if (input.action === 'delete') return chatMessageQuery(scope).change(id, accountId, null);
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 2000) throw createError({ statusCode: 400, statusMessage: 'Invalid message' });
  requireCampusWriting(accountId);
  return chatMessageQuery(scope).change(id, accountId, body);
}
