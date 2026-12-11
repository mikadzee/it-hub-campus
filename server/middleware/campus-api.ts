export default defineEventHandler(event => {
  if (!getRequestURL(event).pathname.startsWith('/api/')) return;
  setResponseHeader(event, 'Cache-Control', 'no-store');
  if (['GET', 'HEAD', 'OPTIONS'].includes(event.method)) return;
  const origin = getRequestHeader(event, 'origin');
  if (getRequestHeader(event, 'sec-fetch-site') === 'cross-site' ||
      (origin && new URL(origin).host !== getRequestURL(event).host)) {
    throw createError({ statusCode: 403, statusMessage: 'Cross-origin request denied' });
  }
});
