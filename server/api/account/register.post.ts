export default defineEventHandler(async event => {
  const body = await readBody(event);
  const field = (name: string) => typeof body?.[name] === 'string' ? body[name].trim() : '';
  const email = field('email').toLowerCase();
  const name = field('name');
  const city = field('city');
  const college = field('college');
  const group = field('group');
  const locations = campusLocations();
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      name.length < 2 || name.length > 100 || password.length < 8 || password.length > 128 ||
      !/[\p{L}]/u.test(password) || !/\d/.test(password) ||
      !Object.hasOwn(locations, city) || !Object.hasOwn(locations[city]!, college) ||
      !locations[city]?.[college]?.includes(group)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid registration data' });
  }
  const result = campusDb().prepare(`
    INSERT OR IGNORE INTO accounts (email, name, city, college, group_name, password_hash, joined_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(email, name, city, college, group, passwordHash(password), new Date().toISOString());
  if (!result.changes) throw createError({ statusCode: 409, statusMessage: 'Account already exists' });
  startCampusSession(event, Number(result.lastInsertRowid));
  return { ok: true };
});
