import { opportunities, opportunityCatalog, opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(event => {
  const account = requireCampusAccount(event);
  const { catalog: kind, id } = getQuery(event);
  const catalog = opportunityCatalog(kind);
  const item = opportunities(catalog, account.role === 'admin').find(entry => entry.id === id);
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Entry not found' });
  if (item.owner !== account.id && account.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  return opportunityDb().prepare(`
    SELECT p.account_id AS accountId, p.status, p.created_at AS createdAt, a.name
    FROM campus_participation p JOIN accounts a ON a.id = p.account_id
    WHERE p.catalog = ? AND p.entry_id = ? AND p.action = ? ORDER BY p.created_at
  `).all(catalog, item.id, catalog === 'clubs' ? 'join' : 'apply');
});
