export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, id, account } = requireIdeaDiscussion(event);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 1000) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
  const parent = input?.parentId ?? null;
  if (parent !== null && (!Number.isSafeInteger(parent) ||
      !db.prepare('SELECT c.id FROM idea_comments c JOIN accounts a ON a.id = c.author_id WHERE c.id = ? AND c.idea_id = ? AND c.deleted = 0 AND a.blocked = 0').get(parent, id))) {
    throw createError({ statusCode: 404, statusMessage: 'Parent comment not found' });
  }
  const result = db.prepare('INSERT INTO idea_comments (idea_id, author_id, body, created_at, parent_id) VALUES (?, ?, ?, ?, ?)')
    .run(id, account.id, body, new Date().toISOString(), parent);
  return { id: Number(result.lastInsertRowid) };
});
