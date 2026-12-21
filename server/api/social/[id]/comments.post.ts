export default defineEventHandler(async event => {
  const { db, id, account } = requireSocialPost(event);
  const input = await readBody(event);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 1000) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
  const inserted = db.prepare('INSERT INTO social_comments (post_id, author_id, body, created_at) VALUES (?, ?, ?, ?)')
    .run(id, account.id, body, new Date().toISOString());
  return { ok: true, id: Number(inserted.lastInsertRowid), body, author: account.name };
});
