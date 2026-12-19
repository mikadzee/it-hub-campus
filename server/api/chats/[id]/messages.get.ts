export default defineEventHandler(event => {
  const { db, id, account, chat } = requireDirectChat(event);
  const before = Number(getQuery(event).before ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid cursor' });
  }
  const messages = db.prepare(`
    SELECT id, body, kind, author_id AS authorId, created_at AS createdAt
    FROM chat_messages WHERE chat_id = ? AND id < ? ORDER BY id DESC LIMIT 41
  `).all(id, before);
  return {
    peer: chat.peer,
    peerId: Number(chat.peerId),
    peerAvatar: String(chat.peerAvatar||''),
    blocked: Boolean(chat.peerBlocked),
    accountId: account.id,
    readId: Number(chat.user_a === account.id ? chat.read_a : chat.read_b),
    peerRead: chat.user_a === account.id ? chat.read_b : chat.read_a,
    messages: messages.slice(0, 40).reverse(),
    hasOlder: messages.length > 40,
  };
});
