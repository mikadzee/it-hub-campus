export default defineEventHandler(event => {
  const { id } = requireCampusAccount(event);
  return campusDb().prepare(`
    SELECT c.id, a.name AS peer, m.body, m.created_at AS createdAt,
      (SELECT count(*) FROM chat_messages x WHERE x.chat_id = c.id AND x.author_id <> :id
        AND x.id > CASE WHEN c.user_a = :id THEN c.read_a ELSE c.read_b END) AS unread
    FROM direct_chats c
    JOIN accounts a ON a.id = CASE WHEN c.user_a = :id THEN c.user_b ELSE c.user_a END
    LEFT JOIN chat_messages m ON m.id = (SELECT max(x.id) FROM chat_messages x WHERE x.chat_id = c.id)
    WHERE c.user_a = :id OR c.user_b = :id
    ORDER BY m.id DESC, c.id DESC
  `).all({ id });
});
