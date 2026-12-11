export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, id, account, chat } = requireDirectChat(event);
  if (chat.peerBlocked) throw createError({ statusCode: 403, statusMessage: 'Recipient unavailable' });
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 2000) throw createError({ statusCode: 400, statusMessage: 'Invalid message' });
  const recent = db.prepare('SELECT count(*) AS total FROM chat_messages WHERE author_id = ? AND created_at >= ?')
    .get(account.id, new Date(Date.now() - 60_000).toISOString());
  if (Number(recent?.total) >= 30) throw createError({ statusCode: 429, statusMessage: 'Too many messages' });
  const createdAt = new Date().toISOString();
  const inserted = db.prepare('INSERT INTO chat_messages (chat_id, author_id, body, created_at) VALUES (?, ?, ?, ?)')
    .run(id, account.id, body, createdAt);
  return { id: Number(inserted.lastInsertRowid), body, authorId: account.id, createdAt };
});
