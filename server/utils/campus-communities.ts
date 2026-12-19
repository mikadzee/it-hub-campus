import { opportunities } from './opportunity-store';
export function communityTopics(city: string) {
  return opportunities('initiatives').filter(item => !item.demo && !['На модерации','Отклонена'].includes(item.status || '') && (!city || !item.city || item.city === city));
}
export function campusCommunities(city: string, accountId: number, topics = communityTopics(city)) {
  const db = campusDb();
  return db.prepare(`
    SELECT t.slug,t.title,t.summary,t.icon,t.accent,t.rules,
      (SELECT count(*) FROM community_members m JOIN accounts a ON a.id=m.account_id WHERE m.slug=t.slug AND m.city=:city AND a.blocked=0) AS members,
      EXISTS(SELECT 1 FROM community_members m WHERE m.slug=t.slug AND m.city=:city AND m.account_id=:account) AS joined,
      coalesce((SELECT m.notifications FROM community_members m WHERE m.slug=t.slug AND m.city=:city AND m.account_id=:account),0) AS notifications
    FROM discussion_categories t WHERE t.enabled=1 ORDER BY t.position,t.title
  `).all({city,account:accountId}).map(row => ({
    slug:String(row.slug), title:String(row.title), summary:String(row.summary), icon:String(row.icon), accent:String(row.accent), rules:String(row.rules),
    members:Number(row.members), joined:!!row.joined, notifications:!!row.notifications,
    topics:topics.filter(item => item.categorySlug === row.slug || item.category === row.title),
  }));
}
