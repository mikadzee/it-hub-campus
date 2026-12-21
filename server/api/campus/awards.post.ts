import { notifyOpportunity, opportunities, opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(async event => {
  requireCampusAccount(event, true);
  const body = await readBody(event);
  const item = opportunities('achievements', true).find(entry => entry.id === body?.id && !entry.hidden);
  const db = opportunityDb();
  if (!item || !Number.isInteger(body?.accountId) || !db.prepare('SELECT id FROM accounts WHERE id = ?').get(body.accountId)) {
    throw createError({ statusCode: 404, statusMessage: 'Achievement or student not found' });
  }
  const result = db.prepare("INSERT OR IGNORE INTO campus_participation VALUES ('achievements', ?, ?, 'award', 'accepted', ?)")
    .run(item.id, body.accountId, new Date().toISOString());
  if (result.changes) notifyOpportunity(body.accountId, 'Получено достижение «' + item.title + '»', 'achievements', item.id);
  return { awarded: Boolean(result.changes) };
});
