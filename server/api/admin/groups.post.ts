export default defineEventHandler(async event => {
  requireCampusAccount(event, true);
  const body = await readBody(event);
  const field = (name: string) => typeof body?.[name] === 'string' ? body[name].trim() : '';
  const city = field('city');
  const college = field('college');
  const name = field('name');
  if ([city, college, name].some(value => !value || value.length > 100)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid group' });
  }
  const created = campusDb().prepare('INSERT OR IGNORE INTO study_groups VALUES (?, ?, ?)').run(city, college, name);
  if (!created.changes) throw createError({ statusCode: 409, statusMessage: 'Group already exists' });
  return { ok: true };
});
