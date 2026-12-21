import { campusAlertPaths, opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(event => {
  const account = currentAccount(event);
  if (!account) return [];
  return opportunityDb().prepare(`SELECT n.id,n.title,n.path,n.created_at AS createdAt,n.read_at AS readAt,
    a.name AS actorName, json_extract(a.profile, '$.avatar') AS actorAvatar
    FROM campus_notifications n LEFT JOIN accounts a ON a.id=n.actor_id AND a.blocked=0
    WHERE n.account_id = ? AND ${campusAlertPaths} ORDER BY n.id DESC LIMIT 100`)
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
