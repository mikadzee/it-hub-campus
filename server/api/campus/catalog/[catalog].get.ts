import { canModerate, canOrganizeEvents } from '#shared/campus-roles';
import { opportunities, opportunityCatalog, opportunityDb } from '../../../utils/opportunity-store';

export default defineEventHandler(event => {
  const catalog = opportunityCatalog(getRouterParam(event, 'catalog'));
  const query = getQuery(event);
  const account = currentAccount(event);
  const manage = query.manage === '1';
  if (manage && catalog === 'events') {
    const actor = requireCampusAccount(event);
    if (!canOrganizeEvents(actor.role)) throw createError({ statusCode: 403, statusMessage: 'Event organizer required' });
  } else if (manage) requireCampusAccount(event, true);
  const entries = opportunities(catalog, manage).filter(item =>
    (!manage || catalog !== 'events' || canModerate(account?.role) || item.owner === account?.id)
    && (catalog !== 'announcements' || manage || !item.city || item.city === account?.city)
    && (typeof query.city !== 'string' || !query.city || !item.city || query.city === item.city)
    && (catalog !== 'initiatives' || manage || !['На модерации', 'Отклонена'].includes(item.status ?? '') || !!account && (item.owner === account.id || (canModerate(account.role) && typeof query.id === 'string'))));
  if (typeof query.id !== 'string') return entries;
  const item = entries.find(entry => entry.id === query.id);
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Opportunity not found' });
  if (catalog === 'initiatives') {
    item.history = opportunityDb().prepare('SELECT status, created_at AS createdAt FROM campus_initiative_history WHERE entry_id = ? ORDER BY id').all(item.id) as typeof item.history;
  }
  return item;
});
