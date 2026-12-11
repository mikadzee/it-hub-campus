import type { H3Event } from 'h3';

export function requireSocialPost(event: H3Event) {
  const account = requireCampusAccount(event);
  const id = Number(getRouterParam(event, 'id'));
  const db = campusDb();
  const post = Number.isSafeInteger(id) && db.prepare(`
    SELECT p.id FROM social_posts p JOIN accounts a ON a.id = p.author_id
    WHERE p.id = ? AND a.blocked = 0
  `).get(id);
  if (!post) throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  return { db, id, account };
}
