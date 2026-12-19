import { opportunityDb } from '../../../utils/opportunity-store';

export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, slug, city, account } = requireCommunityChat(event, input?.city);
  requireCampusWriting(account.id);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 2000) throw createError({ statusCode: 400, statusMessage: 'Invalid message' });
  const createdAt = new Date().toISOString();
  const recent = db.prepare('SELECT count(*) AS total FROM community_messages WHERE author_id=? AND created_at>=?')
    .get(account.id, new Date(Date.now() - 60000).toISOString());
  if (Number(recent?.total) >= 30) throw createError({ statusCode: 429, statusMessage: 'Too many messages' });
  opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const inserted = db.prepare('INSERT INTO community_messages(slug,city,author_id,body,created_at) VALUES (?,?,?,?,?)')
      .run(slug, city, account.id, body, createdAt);
    const path = '/communities?' + new URLSearchParams({ topic: slug, city });
    db.prepare(`
      INSERT INTO campus_notifications(account_id,title,path,created_at)
      SELECT m.account_id, 'Новое сообщение в сообществе «' || c.title || '»', ?, ?
      FROM community_members m
      JOIN accounts a ON a.id=m.account_id
      JOIN discussion_categories c ON c.slug=m.slug
      WHERE m.slug=? AND m.city=? AND m.account_id<>? AND m.notifications=1 AND a.blocked=0
    `).run(path, createdAt, slug, city, account.id);
    db.exec('COMMIT');
    return { id: Number(inserted.lastInsertRowid), body, authorId: account.id, author: account.name,
      avatar: JSON.parse(account.profile).avatar || '', moderator: account.role === 'moderator' ? 1 : 0, createdAt };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
