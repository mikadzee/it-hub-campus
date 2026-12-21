export default defineEventHandler(event => {
  const raw = getRouterParam(event, 'id');
  const id = Number(raw);
  if (!raw || !/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id < 1) {
    throw createError({ statusCode: 404, statusMessage: 'Avatar not found' });
  }
  const viewer = currentAccount(event)?.id ?? 0;
  const row = campusDb().prepare(`
    SELECT image FROM campus_profile_avatars p JOIN accounts a ON a.id = p.account_id
    WHERE a.id = :id AND a.blocked = 0 AND json_extract(a.profile, '$.avatar') LIKE '/api/campus/avatars/%'
      AND (a.id = :viewer
        OR a.role = 'student' AND (a.moderator = 1 OR json_extract(a.profile, '$.directoryVisible') = 1)
        OR EXISTS (SELECT 1 FROM direct_chats WHERE user_a = min(:id, :viewer) AND user_b = max(:id, :viewer))
        OR EXISTS (SELECT 1 FROM community_members m JOIN community_members n ON n.slug = m.slug AND n.city = m.city
                    WHERE m.account_id = :id AND n.account_id = :viewer))
  `).get({ id, viewer });
  if (!(row?.image instanceof Uint8Array)) throw createError({ statusCode: 404, statusMessage: 'Avatar not found' });
  setResponseHeaders(event, {
    'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff',
  });
  return Buffer.from(row.image);
});
