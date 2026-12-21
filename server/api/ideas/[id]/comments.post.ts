import { notifyOpportunity, opportunityDb } from '../../../utils/opportunity-store';
export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, id, account, actual } = requireIdeaDiscussion(event);
  requireCampusWriting(account.id);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 1000) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
  const parent = input?.parentId ?? null;
  if (parent !== null && (!Number.isSafeInteger(parent) ||
      !db.prepare('SELECT c.id FROM idea_comments c JOIN accounts a ON a.id = c.author_id WHERE c.id = ? AND c.idea_id = ? AND c.deleted = 0 AND a.blocked = 0').get(parent, id))) {
    throw createError({ statusCode: 404, statusMessage: 'Parent comment not found' });
  }
  const recipients = new Set<number>();
  if (actual.owner) recipients.add(actual.owner);
  if (parent) {
    const row = db.prepare('SELECT author_id FROM idea_comments WHERE id=? AND idea_id=?').get(parent,id);
    if (row) recipients.add(Number(row.author_id));
  }
  recipients.delete(account.id);
  opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
  const result = db.prepare('INSERT INTO idea_comments (idea_id, author_id, body, created_at, parent_id) VALUES (?, ?, ?, ?, ?)')
    .run(id, account.id, body, new Date().toISOString(), parent);
  for (const recipient of recipients) notifyOpportunity(recipient, account.name + ' ответил(а) в обсуждении «' + actual.title + '»', 'initiatives', id);
  db.exec('COMMIT');
  return { id: Number(result.lastInsertRowid) };
  } catch (error) { db.exec('ROLLBACK'); throw error; }
});
