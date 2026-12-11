export default defineEventHandler(event => {
  requireCampusAccount(event, true);
  const db = campusDb();
  return {
    users: db.prepare('SELECT id, name, email, role, city, group_name, blocked FROM accounts ORDER BY id DESC LIMIT 200').all(),
    audit: db.prepare('SELECT id, actor, action, target, created FROM audit ORDER BY id DESC LIMIT 30').all(),
  };
});
