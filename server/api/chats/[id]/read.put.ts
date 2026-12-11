export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, id, account, chat } = requireDirectChat(event);
  const message = Number.isSafeInteger(input?.id) && db.prepare('SELECT id FROM chat_messages WHERE id = ? AND chat_id = ?').get(input.id, id);
  if (!message) throw createError({ statusCode: 400, statusMessage: 'Invalid message cursor' });
  const column = chat.user_a === account.id ? 'read_a' : 'read_b';
  db.prepare(`UPDATE direct_chats SET ${column} = max(${column}, ?) WHERE id = ?`).run(input.id, id);
  return { ok: true };
});
