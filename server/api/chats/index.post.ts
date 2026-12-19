import { friendDb } from '../../utils/campus-friends';
export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const input = await readBody(event);
  const peer = input?.peer;
  if (!Number.isSafeInteger(peer) || peer < 1 || peer === account.id) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid recipient' });
  }
  const [first, second] = [account.id, peer].sort((a, b) => a - b);
  const db = friendDb();
  const lookup = db.prepare('SELECT id FROM direct_chats WHERE user_a = ? AND user_b = ?');
  const existing = lookup.get(first, second);
  if (existing) return existing;
  requireCampusWriting(account.id);
  const recipient = db.prepare(`
    SELECT id FROM accounts WHERE id = ? AND blocked = 0 AND role = 'student'
      AND (json_extract(profile, '$.directoryVisible') = 1 OR EXISTS(SELECT 1 FROM campus_friendships WHERE user_a=? AND user_b=? AND status='accepted'))
  `).get(peer,first!,second!);
  if (!recipient) throw createError({ statusCode: 404, statusMessage: 'Recipient not available' });
  db.prepare('INSERT OR IGNORE INTO direct_chats (user_a, user_b) VALUES (?, ?)').run(first, second);
  return lookup.get(first, second);
});
