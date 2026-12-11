export default defineEventHandler(event => {
  const manage = getQuery(event).manage === '1';
  if (manage) requireCampusAccount(event, true);
  return campusDb().prepare(`
    SELECT t.*, (SELECT count(*) FROM content c WHERE c.kind = 'ideas' AND c.hidden = 0
      AND json_extract(c.payload, '$.categorySlug') = t.slug) AS topics
    FROM discussion_categories t WHERE t.enabled = 1 OR ?
    ORDER BY t.position, t.title
  `).all(Number(manage));
});
