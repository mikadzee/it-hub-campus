export default defineEventHandler(event => {
  const { db, id } = requireSocialPost(event);
  return db.prepare(`
    SELECT c.id, c.body, a.name AS author FROM social_comments c
    JOIN accounts a ON a.id = c.author_id WHERE c.post_id = ? AND a.blocked = 0
    ORDER BY c.id DESC LIMIT 50
  `).all(id).reverse();
});
