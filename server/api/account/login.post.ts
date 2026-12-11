const attempts = new Map<string, { count: number; until: number }>();
const fallbackHash = passwordHash('invalid-account-placeholder');

export default defineEventHandler(async event => {
  const now = Date.now();
  for (const [key, attempt] of attempts) if (attempt.until <= now) attempts.delete(key);
  const ip = getRequestIP(event) || 'unknown';
  const attempt = attempts.get(ip) || { count: 0, until: now + 60_000 };
  if (++attempt.count > 10) throw createError({ statusCode: 429, statusMessage: 'Retry later' });
  attempts.set(ip, attempt);
  const body = await readBody(event);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || email.length > 254 || !password || password.length > 128) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid credentials' });
  }
  const account = accountByEmail(email);
  const matches = passwordMatches(password, account?.password_hash ?? fallbackHash);
  if (!matches || !account || account.blocked) throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' });
  startCampusSession(event, account.id);
  return visibleAccount(account);
});
