const profileFields = ['about', 'skills', 'specialization', 'department', 'program', 'interests', 'telegram', 'link'] as const;

export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const body = await readBody(event);
  const profile = JSON.parse(account.profile);
  const name = typeof body?.name === 'string' ? body.name.trim() : account.name;
  if (name.length < 2 || name.length > 100) throw createError({ statusCode: 400, statusMessage: 'Invalid name' });
  for (const field of profileFields) {
    if (typeof body?.[field] === 'string') profile[field] = body[field].trim().slice(0, 1000);
  }
  if (typeof body?.course === 'string') {
    const course = body.course.trim();
    if (course && !/^[1-5]$/.test(course)) throw createError({ statusCode: 400, statusMessage: 'Invalid course' });
    profile.course = course;
  }
  if (typeof body?.lookingForTeam === 'boolean') profile.lookingForTeam = body.lookingForTeam;
  if (typeof body?.shareStudyGroup === 'boolean') profile.shareStudyGroup = body.shareStudyGroup;
  if (typeof body?.directoryVisible === 'boolean') profile.directoryVisible = body.directoryVisible;
  campusDb().prepare('UPDATE accounts SET name = ?, profile = ? WHERE id = ?').run(name, JSON.stringify(profile), account.id);
  return visibleAccount({ ...account, name, profile: JSON.stringify(profile) });
});
