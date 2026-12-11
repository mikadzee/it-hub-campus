export default defineEventHandler(event => {
  const account = currentAccount(event);
  const city = normalizeCommunityCity(getQuery(event).city);
  return campusDb().prepare(`
    SELECT t.slug, t.title, t.summary, t.icon, t.accent, t.rules,
      (SELECT count(*) FROM community_members m JOIN accounts a ON a.id = m.account_id
        WHERE m.slug = t.slug AND m.city = :city AND a.blocked = 0) AS members,
      EXISTS(SELECT 1 FROM community_members m
        WHERE m.slug = t.slug AND m.city = :city AND m.account_id = :account) AS joined,
      (SELECT count(*) FROM content c WHERE c.kind = 'ideas' AND c.hidden = 0
        AND json_extract(c.payload, '$.categorySlug') = t.slug
        AND (:city = '' OR json_extract(c.payload, '$.city') = :city)) AS topics
    FROM discussion_categories t WHERE t.enabled = 1 ORDER BY t.position, t.title
  `).all({ city, account: account?.id ?? 0 });
});
