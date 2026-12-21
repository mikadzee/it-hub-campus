import { campusPath, type CampusCatalog } from '#shared/opportunities';
import { opportunities, opportunityDb } from './opportunity-store';

export const followCatalogs = ['projects', 'initiatives', 'events'] as const;
type FollowCatalog = typeof followCatalogs[number];

export function followsPublications(catalog: CampusCatalog): catalog is FollowCatalog {
  return followCatalogs.some(item => item === catalog);
}

export function isFollowPublication(catalog: FollowCatalog, status: unknown) {
  return !['Черновик', 'На модерации', 'Отклонена', 'Архив', 'На доработке'].includes(String(status ?? '')) &&
    (catalog !== 'initiatives' || status !== '');
}

export function notifyFollowers(owner: number, catalog: FollowCatalog, id: string, title: string) {
  const db = opportunityDb();
  const first = db.prepare('INSERT OR IGNORE INTO campus_follow_publications(catalog, entry_id) VALUES (?, ?)')
    .run(catalog, id);
  if (!first.changes) return;
  const noun = { projects: 'проект', initiatives: 'идея', events: 'мероприятие' }[catalog];
  db.prepare(`
    INSERT INTO campus_notifications(account_id, title, path, created_at, actor_id)
    SELECT f.follower_id, author.name || ' · ' || ? || ' «' || ? || '»', ?, ?, author.id
    FROM campus_follows f
    JOIN accounts recipient ON recipient.id = f.follower_id
    JOIN accounts author ON author.id = f.author_id
    WHERE author.id = ? AND f.muted = 0 AND author.blocked = 0 AND recipient.blocked = 0
      AND author.role = 'student' AND (author.moderator = 1 OR json_extract(author.profile, '$.directoryVisible') = 1)
      AND coalesce(json_extract(recipient.profile, '$.followAlerts'), 1) <> 0
  `).run(noun, title, campusPath(catalog, id), new Date().toISOString(), owner);
}

export function followingFeed(accountId: number) {
  const rows = opportunityDb().prepare(`
    SELECT a.id, a.name, json_extract(a.profile, '$.avatar') AS avatar,
      EXISTS (SELECT 1 FROM campus_follows back WHERE back.author_id = f.follower_id
        AND back.follower_id = a.id) AS mutual
    FROM campus_follows f JOIN accounts a ON a.id = f.author_id
    WHERE f.follower_id = ? AND a.blocked = 0 AND a.role = 'student'
      AND (a.moderator = 1 OR json_extract(a.profile, '$.directoryVisible') = 1)
    ORDER BY f.created_at DESC
  `).all(accountId).map(row => ({ id: Number(row.id), name: String(row.name),
    avatar: String(row.avatar ?? ''), mutual: Boolean(row.mutual) }));
  const authors = new Set(rows.map(row => row.id));
  const items = !authors.size ? [] : followCatalogs.flatMap(catalog => opportunities(catalog)
    .filter(item => item.owner && authors.has(item.owner) && !item.hidden && !item.demo && isFollowPublication(catalog, item.status))
    .map(item => ({ id: item.id, title: item.title, author: item.author, catalog, createdAt: item.createdAt,
      path: campusPath(catalog, item.id) })))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, 60);
  return { people: rows, items };
}
