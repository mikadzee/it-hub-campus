import { isCampusAvatar } from '#shared/campus-avatars';
import { interestGroups, skillGroups, validateProfileOptions } from '#shared/profile-options';

const profileFields = ['about', 'specialization', 'department', 'program', 'telegram', 'link'] as const;

export default defineEventHandler(async event => {
  const body = await readBody(event);
  const account = requireCampusAccount(event);
  const profile = JSON.parse(account.profile);
  if (Object.hasOwn(body ?? {},'avatar')) { if (body.avatar !== '' && !isCampusAvatar(body.avatar)) throw createError({statusCode:400,statusMessage:'Invalid avatar'}); profile.avatar=body.avatar; }
  const name = typeof body?.name === 'string' ? body.name.trim() : account.name;
  if (name.length < 2 || name.length > 100) throw createError({ statusCode: 400, statusMessage: 'Invalid name' });
  for (const field of profileFields) {
    if (typeof body?.[field] === 'string') profile[field] = body[field].trim().slice(0, 1000);
  }
  for (const [field, groups] of [['skills', skillGroups], ['interests', interestGroups]] as const) {
    if (!body || !Object.hasOwn(body, field)) continue;
    const selected = validateProfileOptions(body[field], groups);
    if (selected === null) throw createError({ statusCode: 400, statusMessage: 'Select interests and skills from the catalog' });
    profile[field] = selected;
  }
  if (typeof body?.course === 'string') {
    const course = body.course.trim();
    if (course && !/^[1-5]$/.test(course)) throw createError({ statusCode: 400, statusMessage: 'Invalid course' });
    profile.course = course;
  }
  if (typeof body?.lookingForTeam === 'boolean') profile.lookingForTeam = body.lookingForTeam;
  if (typeof body?.shareStudyGroup === 'boolean') profile.shareStudyGroup = body.shareStudyGroup;
  if (typeof body?.directoryVisible === 'boolean') profile.directoryVisible = body.directoryVisible;
  if (typeof body?.portfolioVisible === 'boolean') profile.portfolioVisible = body.portfolioVisible;
  if (typeof body?.followAlerts === 'boolean') profile.followAlerts = body.followAlerts;
  for (const key of ['chatAlerts', 'subscriberAlerts', 'friendAlerts'] as const) {
    if (typeof body?.[key] === 'boolean') profile[key] = body[key];
  }
  if (typeof body?.notificationSound === 'boolean') profile.notificationSound = body.notificationSound;
  if (typeof body?.opportunityAlerts === 'boolean') profile.opportunityAlerts = body.opportunityAlerts;
  for (const field of ['shareFriends','shareEvents','shareCommunities'] as const) if (typeof body?.[field] === 'boolean') profile[field] = body[field];
  const db = campusDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE accounts SET name = ?, profile = ? WHERE id = ?').run(name, JSON.stringify(profile), account.id);
    if (Object.hasOwn(body ?? {}, 'avatar')) db.prepare('DELETE FROM campus_profile_avatars WHERE account_id = ?').run(account.id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return visibleAccount({ ...account, name, profile: JSON.stringify(profile) });
});
