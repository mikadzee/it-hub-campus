import { type CampusAction, type CampusCatalog } from '#shared/opportunities';
import { notifyOpportunity, opportunities, opportunityCatalog, opportunityDb } from '../../utils/opportunity-store';

const allowed: Record<string, CampusCatalog[]> = {
  bookmark: ['events', 'career'], register: ['events'], apply: ['projects', 'career'], vote: ['initiatives'], join: ['clubs'],
};

export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const body = await readBody(event);
  const catalog = opportunityCatalog(body?.catalog);
  const action = body?.action as CampusAction;
  if (!Object.hasOwn(allowed, action) || !allowed[action]?.includes(catalog) || typeof body.id !== 'string' || typeof body.active !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid action' });
  }

  const db = opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const item = opportunities(catalog).find(item => item.id === body.id);
    if (!item || (catalog === 'initiatives' && ['На модерации', 'Отклонена'].includes(item.status ?? ''))) {
      throw createError({ statusCode: 404, statusMessage: 'Entry not found' });
    }
    const current = db.prepare('SELECT status FROM campus_participation WHERE catalog = ? AND entry_id = ? AND account_id = ? AND action = ?')
      .get(catalog, item.id, account.id, action);
    if (!body.active) {
      db.prepare('DELETE FROM campus_participation WHERE catalog = ? AND entry_id = ? AND account_id = ? AND action = ?')
        .run(catalog, item.id, account.id, action);
    } else if (!current) {
      const expired = item.deadline && Date.parse(item.deadline) <= Date.now();
      if (action === 'register' && (expired || item.past || item.status === 'Отменено' || (item.capacity && (item.participants ?? 0) >= item.capacity))) {
        throw createError({ statusCode: 409, statusMessage: 'Registration unavailable', message: 'Регистрация закрыта или мест больше нет.' });
      }
      if (action === 'apply' && (expired || (catalog === 'projects' && (!item.openRole || item.owner === account.id)) || (catalog === 'career' && item.externalUrl))) {
        throw createError({ statusCode: 409, statusMessage: 'Application unavailable', message: 'Подача заявки сейчас недоступна.' });
      }
      const status = action === 'apply' || action === 'join' ? 'pending' : 'active';
      db.prepare('INSERT INTO campus_participation VALUES (?,?,?,?,?,?)')
        .run(catalog, item.id, account.id, action, status, new Date().toISOString());
      if (action === 'register') notifyOpportunity(account.id, 'Участие подтверждено: «' + item.title + '»', catalog, item.id);
      if (status === 'pending' && item.owner && item.owner !== account.id) {
        notifyOpportunity(item.owner, 'Новая заявка: «' + item.title + '»', catalog, item.id);
      }
    }
    db.exec('COMMIT');
    return { active: body.active };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
