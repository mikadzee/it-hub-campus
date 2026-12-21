export default defineEventHandler(event => {
  const { db, id, account, moderator } = requireIdeaDiscussion(event);
  return db.prepare(`
    SELECT c.id, CASE WHEN c.deleted THEN '' ELSE c.body END AS body,
      c.created_at AS createdAt, c.edited_at AS editedAt, a.name AS author, a.moderator AS moderator, c.author_id AS authorId, json_extract(a.profile,'$.avatar') AS avatar, c.deleted,
      c.parent_id AS parentId, CASE WHEN p.deleted = 0 AND pa.blocked = 0 THEN pa.name END AS parentAuthor,
      (c.deleted = 0 AND (c.author_id = ? OR ? = 1)) AS canDelete,
      (c.deleted = 0 AND c.author_id = ?) AS canEdit
    FROM idea_comments c JOIN accounts a ON a.id = c.author_id
    LEFT JOIN idea_comments p ON p.id = c.parent_id
    LEFT JOIN accounts pa ON pa.id = p.author_id
    WHERE c.idea_id = ? AND a.blocked = 0 ORDER BY c.id DESC LIMIT 50
  `).all(account.id, Number(moderator), account.id, id).reverse();
});
