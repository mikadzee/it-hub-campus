export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { db, id, account, moderator } = requireIdeaDiscussion(event);
  if (!Number.isSafeInteger(input?.commentId)) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
  const comment = db.prepare('SELECT author_id FROM idea_comments WHERE id = ? AND idea_id = ? AND deleted = 0')
    .get(input.commentId, id);
  if (!comment) throw createError({ statusCode: 404, statusMessage: 'Comment not found' });
  if (input.remove === true && (account.id === comment.author_id || moderator)) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare("UPDATE idea_comments SET deleted = 1, body = '' WHERE id = ?").run(input.commentId);
      if (account.id !== comment.author_id) recordCampusModeration(account.id, 'idea_comment_delete', 'comment', input.commentId, id);
      db.exec('COMMIT');
      return { ok: true };
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  if (account.id !== comment.author_id) throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  requireCampusWriting(account.id);
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 1000) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
  db.prepare('UPDATE idea_comments SET body = ?, edited_at = ? WHERE id = ?')
    .run(body, new Date().toISOString(), input.commentId);
  return { ok: true };
});
