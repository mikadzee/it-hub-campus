import { opportunityDb } from '../../../utils/opportunity-store';
import { recordCampusModeration } from '../../../utils/campus-moderation';

export default defineEventHandler(async event => {
  const actor = requireCampusModerator(event);
  const input = await readBody(event);
  const id = input?.id;
  const action = input?.action;
  if (!Number.isSafeInteger(id) || id < 1 || !['organizer', 'restrict', 'lift'].includes(action)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid account action' });
  }
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  const minutes = input.minutes;
  if (action === 'organizer' && typeof input.enabled !== 'boolean'
    || action === 'restrict' && (!reason || reason.length > 500 || (minutes !== null &&
      (!Number.isInteger(minutes) || minutes < 1 || minutes > 60 * 24 * 365)))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid moderation settings' });
  }
  const db = opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const target = db.prepare('SELECT role,moderator,event_organizer FROM accounts WHERE id=?').get(id);
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Account not found' });
    if (actor.id === id || target.role === 'admin' || (target.moderator && actor.role !== 'admin')) {
      throw createError({ statusCode: 403, statusMessage: 'Protected account' });
    }

    let notice = '';
    if (action === 'organizer') {
      if (Number(input.enabled) !== Number(target.event_organizer)) {
        db.prepare('UPDATE accounts SET event_organizer=? WHERE id=?').run(Number(input.enabled), id);
        recordCampusModeration(actor.id, input.enabled ? 'organizer_grant' : 'organizer_revoke', 'account', id);
        notice = input.enabled ? 'Вам выдана роль организатора мероприятий.' : 'Роль организатора мероприятий отозвана.';
      }
    } else if (action === 'restrict') {
      const expiresAt = minutes === null ? null : Date.now() + minutes * 60_000;
      db.prepare(`
        INSERT INTO campus_write_restrictions(account_id,actor_id,reason,expires_at,created_at) VALUES (?,?,?,?,?)
        ON CONFLICT(account_id) DO UPDATE SET actor_id=excluded.actor_id,reason=excluded.reason,
          expires_at=excluded.expires_at,created_at=excluded.created_at
      `).run(id, actor.id, reason, expiresAt, new Date().toISOString());
      recordCampusModeration(actor.id, expiresAt === null ? 'writing_ban' : 'writing_timeout', 'account', id,
        expiresAt === null ? reason : reason + ' · до ' + new Date(expiresAt).toISOString());
      notice = 'Модератор ограничил отправку сообщений и комментариев. Причина: ' + reason;
    } else if (db.prepare('DELETE FROM campus_write_restrictions WHERE account_id=?').run(id).changes) {
      recordCampusModeration(actor.id, 'writing_lift', 'account', id);
      notice = 'Ограничение на отправку сообщений снято.';
    }
    if (notice) db.prepare('INSERT INTO campus_notifications(account_id,title,path,created_at) VALUES (?,?,?,?)')
      .run(id, notice, action === 'organizer' ? '/events' : '/settings', new Date().toISOString());
    db.exec('COMMIT');
    return { ok: true };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
