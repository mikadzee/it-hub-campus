export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const input = await readBody(event);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 2000) throw createError({ statusCode: 400, statusMessage: 'Invalid post' });

  campusDb().prepare('INSERT INTO social_posts (author_id, body, created_at) VALUES (?, ?, ?)')
    .run(account.id, body, new Date().toISOString());
  return { ok: true };
});
