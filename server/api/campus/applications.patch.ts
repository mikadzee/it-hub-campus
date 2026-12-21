import { notifyOpportunity, opportunities, opportunityCatalog, opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const body = await readBody(event);
  const catalog = opportunityCatalog(body?.catalog);
  if (!['projects', 'clubs', 'career'].includes(catalog) || !['accepted', 'rejected'].includes(body?.status) || !Number.isInteger(body?.accountId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid decision' });
  }
  const item = opportunities(catalog, account.role === 'admin').find(entry => entry.id === body.id);
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Entry not found' });
  if (item.owner !== account.id && account.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  const db = opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db.prepare("UPDATE campus_participation SET status = ? WHERE catalog = ? AND entry_id = ? AND account_id = ? AND action = ? AND status = 'pending'")
      .run(body.status, catalog, item.id, body.accountId, catalog === 'clubs' ? 'join' : 'apply');
    if (!result.changes) throw createError({ statusCode: 409, statusMessage: 'Application already processed' });
    notifyOpportunity(body.accountId, (body.status === 'accepted' ? 'Заявка принята: «' : 'Заявка отклонена: «') + item.title + '»', catalog, item.id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { status: body.status };
});
