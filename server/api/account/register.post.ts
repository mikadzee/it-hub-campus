import { isCampusAvatar } from '#shared/campus-avatars';
import { interestGroups, skillGroups, validateProfileOptions } from '#shared/profile-options';
import { decodeCampusAvatar, storeCampusAvatar } from '../../utils/campus-avatar';
import { studyGroupMetaDb } from '../../utils/study-group-meta';

export default defineEventHandler(async event => {
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > 420_000) throw createError({ statusCode: 413, statusMessage: 'Registration payload too large' });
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
  const groupMeta = studyGroupMetaDb().prepare('SELECT direction, course FROM campus_group_metadata WHERE city = ? AND college = ? AND name = ?').get(city, college, group);
  const interests = validateProfileOptions(body?.interests ?? [], interestGroups);
  const skills = validateProfileOptions(body?.skills ?? [], skillGroups);
  if (interests === null || skills === null) throw createError({ statusCode: 400, statusMessage: 'Select interests and skills from the catalog' });
  if (body?.avatar !== undefined && body.avatar !== '' && !isCampusAvatar(body.avatar)) throw createError({statusCode:400,statusMessage:'Invalid avatar'});
  const profile = JSON.stringify({ specialization: groupMeta?.direction ?? '', course: groupMeta?.course ?? '',
    directoryVisible: body?.directoryVisible === undefined || body.directoryVisible === true, interests, skills, avatar: isCampusAvatar(body?.avatar) ? body.avatar : '' });
  const photo = body?.avatarImage ? decodeCampusAvatar(body.avatarImage) : null;
  const db = campusDb();
  const hash = passwordHash(password);
  let accountId: number;
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db.prepare(`
    INSERT OR IGNORE INTO accounts (email, name, city, college, group_name, password_hash, joined_at, profile)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(email, name, city, college, group, hash, new Date().toISOString(), profile);
    if (!result.changes) throw createError({ statusCode: 409, statusMessage: 'Account already exists' });
    accountId = Number(result.lastInsertRowid);
    if (photo) storeCampusAvatar(db, accountId, photo);
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
  startCampusSession(event, accountId);
  return { ok: true };
});
