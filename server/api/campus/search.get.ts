import { campusCatalogs } from '#shared/opportunities';
import { opportunities } from '../../utils/opportunity-store';

export default defineEventHandler(event => {
  const { q } = getQuery(event);
  const query = typeof q === 'string' ? q.trim().toLowerCase().slice(0, 100) : '';
  if (!query) return [];
  const account = currentAccount(event);
  return campusCatalogs.flatMap(catalog => opportunities(catalog)
    .filter(item => (catalog !== 'initiatives' || !['На модерации', 'Отклонена'].includes(item.status ?? '') || !!account && item.owner === account.id)
      && (catalog !== 'announcements' || !item.city || item.city === account?.city)
      && [item.title, item.description, item.category, ...item.tags].some(field => field.toLowerCase().includes(query)))
    .slice(0, 8).map(item => ({ ...item, catalog })));
});
