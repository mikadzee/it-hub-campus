export default defineEventHandler(event => {
  const path = getRequestURL(event).pathname;
  if (/^\/api\/(?:social|students|content)(?:\/|$)/.test(path)) {
    throw createError({ statusCode: 410, statusMessage: 'Legacy social feature retired' });
  }
});
