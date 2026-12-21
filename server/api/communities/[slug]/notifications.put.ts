export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, slug, city, account } = requireCommunityChat(event, input?.city);
  if (typeof input.notifications !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid notification preference' });
  }
  db.prepare('UPDATE community_members SET notifications=? WHERE slug=? AND city=? AND account_id=?')
    .run(Number(input.notifications), slug, city, account.id);
  return { notifications: input.notifications };
});
