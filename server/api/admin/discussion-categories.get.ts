export default defineEventHandler(event => {
  requireCampusModerator(event);
  return campusDb().prepare(`
    SELECT c.slug,c.title,c.summary,c.rules,c.icon,c.accent,c.position,c.enabled,
      (SELECT count(*) FROM community_members j WHERE j.slug=c.slug) AS members,
      (SELECT count(*) FROM community_messages m WHERE m.slug=c.slug) AS messages
    FROM discussion_categories c ORDER BY c.position,c.title
  `).all().map(row => ({ ...row, enabled: Boolean(row.enabled) }));
});
