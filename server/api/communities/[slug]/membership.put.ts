export default defineEventHandler(async event => {
  const body = await readBody(event);
  const account = requireCampusAccount(event);
  const slug = getRouterParam(event, 'slug');
  const city = normalizeCommunityCity(body?.city);
  const db = campusDb();
  const space = slug && db.prepare('SELECT enabled FROM discussion_categories WHERE slug = ?').get(slug);
  if (!space || (body?.joined === true && !space.enabled)) {
    throw createError({ statusCode: 404, statusMessage: 'Community unavailable' });
  }
  if (typeof body?.joined !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Invalid membership' });
  if (body.joined) {
    db.prepare(`
      INSERT OR IGNORE INTO community_members (slug, city, account_id, read_id)
      SELECT ?, ?, ?, coalesce(max(id),0) FROM community_messages WHERE slug=? AND city=?
    `).run(slug!, city, account.id, slug!, city);
  } else {
    db.prepare('DELETE FROM community_members WHERE slug = ? AND city = ? AND account_id = ?').run(slug!, city, account.id);
  }
  return { ok: true };
});
