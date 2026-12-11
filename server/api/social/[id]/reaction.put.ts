export default defineEventHandler(async event => {
  const { db, id, account } = requireSocialPost(event);
  const input = await readBody(event);
  if (typeof input?.active !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Invalid reaction' });
  const sql = input.active
    ? 'INSERT OR IGNORE INTO social_reactions (post_id, account_id) VALUES (?, ?)'
    : 'DELETE FROM social_reactions WHERE post_id = ? AND account_id = ?';
  db.prepare(sql).run(id, account.id);
  return db.prepare('SELECT count(*) AS reactions FROM social_reactions WHERE post_id = ?').get(id);
});
