import type { H3Event } from 'h3';

export function requireDirectChat(event: H3Event) {
  const account = requireCampusAccount(event);
  const id = Number(getRouterParam(event, 'id'));
  const db = campusDb();
  const chat = Number.isSafeInteger(id) && db.prepare(`
    SELECT c.*, a.name AS peer, a.id AS peerId, json_extract(a.profile,'$.avatar') AS peerAvatar, a.blocked AS peerBlocked FROM direct_chats c
    JOIN accounts a ON a.id = CASE WHEN c.user_a = ? THEN c.user_b ELSE c.user_a END
    WHERE c.id = ? AND (c.user_a = ? OR c.user_b = ?)
  `).get(account.id, id, account.id, account.id);
  if (!chat) throw createError({ statusCode: 404, statusMessage: 'Chat not found' });
  return { db, id, account, chat };
}
