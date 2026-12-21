import { canModerate, canOrganizeEvents } from '#shared/campus-roles';
import { notifyOpportunity, opportunityDb } from '../../../utils/opportunity-store';

export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  if (!canOrganizeEvents(account.role)) throw createError({ statusCode: 403, statusMessage: 'Event organizer required' });
  const input = await readBody(event);
  if (typeof input?.id !== 'string' || !input.id || input.id.length > 120 || typeof input.archived !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid archive request' });
  }
  const { id, archived } = input;
  const db = opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const v4 = db.prepare("SELECT owner,payload,archived FROM campus_opportunities WHERE id=? AND catalog='events'").get(id);
    const entry = v4 ?? db.prepare("SELECT owner,payload,hidden AS archived FROM content WHERE id=? AND kind='events'").get(id);
    if (!entry) throw createError({ statusCode: 404, statusMessage: 'Event not found' });
    if (entry.owner !== account.id && !canModerate(account.role)) {
      throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
    }
    if (entry.archived !== Number(archived)) {
      if (v4) db.prepare("UPDATE campus_opportunities SET archived=? WHERE id=? AND catalog='events'").run(Number(archived), id);
      else db.prepare("UPDATE content SET hidden=? WHERE id=? AND kind='events'").run(Number(archived), id);
      const title = String(JSON.parse(String(entry.payload)).title ?? '');
      recordCampusModeration(account.id, archived ? 'event_archive' : 'event_restore', 'event', id, title);
      const participants = db.prepare("SELECT account_id FROM campus_participation WHERE catalog='events' AND entry_id=? AND action='register' AND status='active'").all(id);
      for (const row of participants) {
        if (archived) {
          const person = db.prepare('SELECT profile FROM accounts WHERE id=? AND blocked=0').get(row.account_id!);
          if (person && JSON.parse(String(person.profile)).opportunityAlerts !== false) {
            db.prepare('INSERT INTO campus_notifications(account_id,title,path,created_at) VALUES (?,?,?,?)')
              .run(row.account_id!, 'Мероприятие снято с афиши: «' + title + '»', '/events', new Date().toISOString());
          }
        } else notifyOpportunity(Number(row.account_id), 'Мероприятие снова в афише: «' + title + '»', 'events', id);
      }
    }
    db.exec('COMMIT');
    return { archived };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
