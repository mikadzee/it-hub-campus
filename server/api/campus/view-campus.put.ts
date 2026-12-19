export default defineEventHandler(async event => {
  const body = await readBody(event);
  const city = body?.city;
  if (typeof city !== 'string' || (city && !Object.hasOwn(campusLocations(), city))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid campus' });
  }
  const account = currentAccount(event);
  if (account) {
    const profile = JSON.parse(account.profile);
    profile.viewCampus = city;
    campusDb().prepare('UPDATE accounts SET profile = ? WHERE id = ?').run(JSON.stringify(profile), account.id);
  }
  setCookie(event, 'ithub-view-campus', city, { maxAge: 60 * 60 * 24 * 365, path: '/', sameSite: 'lax' });
  return { city };
});
