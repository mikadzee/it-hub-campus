export default defineEventHandler(event => {
  const account = requireCampusAccount(event);
  const before = Number(getQuery(event).before ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid cursor' });
  }

  return campusDb().prepare(`
    SELECT p.id, p.body, p.created_at AS createdAt, a.name AS author,
      (SELECT count(*) FROM social_reactions r WHERE r.post_id = p.id) AS reactions,
      EXISTS(SELECT 1 FROM social_reactions r WHERE r.post_id = p.id AND r.account_id = ?) AS reacted,
      (SELECT count(*) FROM social_comments c JOIN accounts ca ON ca.id = c.author_id
        WHERE c.post_id = p.id AND ca.blocked = 0) AS comments
    FROM social_posts p JOIN accounts a ON a.id = p.author_id
    WHERE a.blocked = 0 AND p.id < ?
    ORDER BY p.id DESC LIMIT 20
  `).all(account.id, before);
});
