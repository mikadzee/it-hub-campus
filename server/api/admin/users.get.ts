export default defineEventHandler(event => {
  requireCampusAccount(event, true);
  const db = campusDb();
  return {
    users: db.prepare(`SELECT id, name, email, CASE WHEN role='student' AND moderator=1 THEN 'moderator' WHEN role='student' AND event_organizer=1 THEN 'organizer' ELSE role END AS role,
      city, group_name, blocked FROM accounts ORDER BY id DESC LIMIT 200`).all(),
    audit: db.prepare('SELECT id, actor, action, target, created FROM audit ORDER BY id DESC LIMIT 30').all(),
  };
});
