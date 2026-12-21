export default defineEventHandler(event => {
  const account = requireCampusAccount(event);
  return campusDb().prepare(`
    SELECT j.slug, j.city, c.title AS peer, c.icon, j.pinned_at AS pinnedAt, j.notifications=0 AS muted,
      latest.body, latest.author_id AS authorId, latest.created_at AS createdAt,
      (SELECT count(*) FROM community_messages m JOIN accounts a ON a.id=m.author_id
        WHERE m.slug=j.slug AND m.city=j.city AND m.id>j.read_id AND m.author_id<>:id AND a.blocked=0 AND m.deleted=0) AS unread
    FROM community_members j
    JOIN discussion_categories c ON c.slug=j.slug AND c.enabled=1
    LEFT JOIN community_messages latest ON latest.id=(
      SELECT m.id FROM community_messages m JOIN accounts a ON a.id=m.author_id
      WHERE m.slug=j.slug AND m.city=j.city AND a.blocked=0 AND m.deleted=0 ORDER BY m.id DESC LIMIT 1
    )
    WHERE j.account_id=:id
    ORDER BY latest.created_at DESC, c.position, j.city
  `).all({ id: account.id }).map(row => ({ ...row, muted: Boolean(row.muted) }));
});
