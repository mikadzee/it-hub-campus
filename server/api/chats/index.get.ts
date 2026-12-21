export default defineEventHandler(event => {
  const { id } = requireCampusAccount(event);
  return campusDb().prepare(`
    SELECT c.id, a.name AS peer, a.id AS peerId, json_extract(a.profile,'$.avatar') AS peerAvatar, CASE WHEN m.kind='photo' THEN '📷 Фотография' WHEN m.kind='sticker' THEN 'Стикер' ELSE m.body END AS body, m.author_id AS authorId, m.created_at AS createdAt,
      p.pinned_at AS pinnedAt, coalesce(p.muted, 0) AS muted,
      (SELECT count(*) FROM chat_messages x WHERE x.chat_id = c.id AND x.deleted = 0 AND x.author_id <> :id
        AND x.id > CASE WHEN c.user_a = :id THEN c.read_a ELSE c.read_b END) AS unread
    FROM direct_chats c
    JOIN accounts a ON a.id = CASE WHEN c.user_a = :id THEN c.user_b ELSE c.user_a END
    LEFT JOIN chat_messages m ON m.id = (SELECT max(x.id) FROM chat_messages x WHERE x.chat_id = c.id AND x.deleted = 0)
    LEFT JOIN direct_chat_preferences p ON p.chat_id = c.id AND p.account_id = :id
    WHERE c.user_a = :id OR c.user_b = :id
    ORDER BY m.id DESC, c.id DESC
  `).all({ id }).map(row => ({ ...row, muted: Boolean(row.muted) }));
});
