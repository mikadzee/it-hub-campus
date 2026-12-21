import { opportunityDb } from '../../utils/opportunity-store';

export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const input = await readBody(event);
  const { peer, following, muted } = input ?? {};
  if (!Number.isSafeInteger(peer) || peer < 1 || peer === account.id ||
      (typeof following !== 'boolean' && typeof muted !== 'boolean')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid subscription' });
  }
  const db = opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (following === true) {
      const target = db.prepare(`SELECT name, profile FROM accounts WHERE id = ? AND blocked = 0 AND role = 'student'
        AND (moderator = 1 OR json_extract(profile, '$.directoryVisible') = 1)`).get(peer);
      if (!target) throw createError({ statusCode: 404, statusMessage: 'Profile unavailable' });
      const now = new Date().toISOString();
      const priorNotice = '/profile/' + account.id;
      const title = account.name + ' подписался на ваш профиль';
      const insert = db.prepare('INSERT OR IGNORE INTO campus_follows(follower_id, author_id, created_at) VALUES (?, ?, ?)')
        .run(account.id, peer, now);
      if (insert.changes && JSON.parse(String(target.profile)).subscriberAlerts !== false &&
          !db.prepare('SELECT 1 FROM campus_notifications WHERE account_id = ? AND title = ? AND path = ?').get(peer, title, priorNotice)) {
        db.prepare('INSERT INTO campus_notifications(account_id, title, path, created_at, actor_id) VALUES (?, ?, ?, ?, ?)')
          .run(peer, title, priorNotice, now, account.id);
      }
    } else if (following === false) {
      db.prepare('DELETE FROM campus_follows WHERE follower_id = ? AND author_id = ?').run(account.id, peer);
    }
    if (typeof muted === 'boolean' && following !== false) {
      const changed = db.prepare('UPDATE campus_follows SET muted = ? WHERE follower_id = ? AND author_id = ?')
        .run(Number(muted), account.id, peer);
      if (!changed.changes) throw createError({ statusCode: 404, statusMessage: 'Subscription unavailable' });
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { ok: true };
});
