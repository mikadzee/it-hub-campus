import { studyGroupMetaDb } from '../../utils/study-group-meta';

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
  const direction = field('direction');
  const course = field('course');
  if ((direction || course) && (!direction || direction.length > 100 || !/^[1-5]$/.test(course))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid academic metadata' });
  }
  const db = studyGroupMetaDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const created = db.prepare('INSERT OR IGNORE INTO study_groups VALUES (?, ?, ?)').run(city, college, name);
    if (!created.changes) throw createError({ statusCode: 409, statusMessage: 'Group already exists' });
    if (direction) db.prepare('INSERT OR REPLACE INTO campus_group_metadata VALUES (?, ?, ?, ?, ?)').run(city, college, name, direction, course);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { ok: true };
});
