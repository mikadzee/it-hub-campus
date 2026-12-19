import { createError } from 'h3';
import { campusDb } from './campus-db';

export function activeWriteRestriction(accountId: number) {
  const restriction = campusDb().prepare(`
    SELECT reason, expires_at AS expiresAt FROM campus_write_restrictions
    WHERE account_id=? AND (expires_at IS NULL OR expires_at>?)
  `).get(accountId, Date.now());
  return restriction ? {
    reason: String(restriction.reason),
    expiresAt: typeof restriction.expiresAt === 'number' ? restriction.expiresAt : null,
  } : null;
}

export function requireCampusWriting(accountId: number) {
  const restriction = activeWriteRestriction(accountId);
  if (!restriction) return;
  const message = restriction.expiresAt === null
    ? 'Отправка сообщений ограничена бессрочно.'
    : 'Отправка ограничена до ' + new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow',
    }).format(restriction.expiresAt) + ' (МСК).';
  throw createError({ statusCode: 403, statusMessage: 'Writing restricted', message, data: { code: 'writing_restricted', ...restriction } });
}

export function recordCampusModeration(actorId: number, action: string, type: string, targetId: number | string, details = '') {
  campusDb().prepare(`
    INSERT INTO campus_moderation_log(actor_id,action,target_type,target_id,details,created_at)
    VALUES (?,?,?,?,?,?)
  `).run(actorId, action, type, String(targetId), details, new Date().toISOString());
}
