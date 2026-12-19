export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, slug, city, account } = requireCommunityChat(event, input?.city);
  const message = Number.isSafeInteger(input?.id) && db.prepare('SELECT id FROM community_messages WHERE id=? AND slug=? AND city=?')
    .get(input.id, slug, city);
  if (!message) throw createError({ statusCode: 400, statusMessage: 'Invalid message cursor' });
  db.prepare('UPDATE community_members SET read_id=max(read_id,?) WHERE slug=? AND city=? AND account_id=?')
    .run(input.id, slug, city, account.id);
  return { ok: true };
});
