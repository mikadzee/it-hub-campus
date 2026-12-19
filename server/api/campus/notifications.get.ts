import { campusAlertPaths, opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(event => {
  const account = currentAccount(event);
  if (!account) return [];
  return opportunityDb().prepare(`SELECT id,title,path,created_at AS createdAt,read_at AS readAt FROM campus_notifications WHERE account_id = ? AND ${campusAlertPaths} ORDER BY id DESC LIMIT 100`)
    .all(account.id)
    .map(item => {
      const path = String(item.path);
      if (path.startsWith('/communities?topic=')) {
        const query = new URLSearchParams(path.split('?')[1]);
        return { ...item, path: '/chats?' + new URLSearchParams({ community: query.get('topic') ?? '', city: query.get('city') ?? '' }) };
      }
      return { ...item, path: path.replace(/^\/initiatives\//, '/ideas/') };
    });
});
