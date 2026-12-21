import { campusAlertPaths, opportunityDb } from './opportunity-store';

export function campusLiveState(accountId: number) {
  const db = opportunityDb();
  const alerts = db.prepare(`
    SELECT coalesce(max(id),0) AS latest, count(*) AS total,
      coalesce(sum(CASE WHEN read_at IS NULL THEN 1 ELSE 0 END),0) AS unread
    FROM campus_notifications WHERE account_id = :id
      AND ${campusAlertPaths}
  `).get({ id: accountId })!;
  const chats = db.prepare(`
    SELECT coalesce(max(m.id),0) AS latest, count(DISTINCT c.id) AS total, coalesce(sum(m.revision),0) AS revision,
      coalesce(sum(CASE WHEN m.deleted = 0 AND m.author_id <> :id AND m.id >
        CASE WHEN c.user_a = :id THEN c.read_a ELSE c.read_b END THEN 1 ELSE 0 END),0) AS unread
    FROM direct_chats c LEFT JOIN chat_messages m ON c.id = m.chat_id
    WHERE c.user_a = :id OR c.user_b = :id
  `).get({ id: accountId })!;
  const reads = db.prepare(`
    SELECT coalesce(sum(read_a + read_b),0) AS total FROM direct_chats WHERE user_a = :id OR user_b = :id
  `).get({ id: accountId })!;
  const incoming = db.prepare(`
    SELECT m.id, c.id AS chatId FROM chat_messages m JOIN direct_chats c ON c.id=m.chat_id
    LEFT JOIN direct_chat_preferences p ON p.chat_id=c.id AND p.account_id=:id
    WHERE :id IN (c.user_a,c.user_b) AND m.deleted=0 AND m.author_id<>:id AND coalesce(p.muted,0)=0
      AND m.id>CASE WHEN c.user_a=:id THEN c.read_a ELSE c.read_b END ORDER BY m.id DESC LIMIT 1
  `).get({ id: accountId });
  const latestReceived = db.prepare(`
    SELECT max(m.id) AS id FROM chat_messages m JOIN direct_chats c ON c.id=m.chat_id
    WHERE :id IN (c.user_a,c.user_b) AND m.author_id<>:id AND m.deleted=0
  `).get({ id: accountId });
  const community = db.prepare(`
    SELECT coalesce(max(m.id),0) AS latest, count(m.id) AS total, coalesce(sum(m.revision),0) AS revision,
      coalesce(sum(CASE WHEN m.deleted=0 AND m.id>j.read_id AND m.author_id<>:id AND a.blocked=0 THEN 1 ELSE 0 END),0) AS unread
    FROM community_members j
    JOIN discussion_categories c ON c.slug=j.slug AND c.enabled=1
    LEFT JOIN community_messages m ON m.slug=j.slug AND m.city=j.city
    LEFT JOIN accounts a ON a.id=m.author_id
    WHERE j.account_id=:id
  `).get({ id: accountId })!;
  const preferences = db.prepare(`
    SELECT chat_id, muted, pinned_at FROM direct_chat_preferences WHERE account_id=? ORDER BY chat_id
  `).all(accountId);
  const memberships = db.prepare(`
    SELECT j.slug,j.city,j.notifications,j.pinned_at FROM community_members j
    JOIN discussion_categories c ON c.slug=j.slug AND c.enabled=1
    WHERE j.account_id=? ORDER BY j.slug,j.city
  `).all(accountId);
  return {
    alertVersion: JSON.stringify(alerts), latestAlert: Number(alerts.latest),
    chatVersion: JSON.stringify([chats, reads, community, preferences, memberships]),
    chatUnread: Number(chats.unread) + Number(community.unread),
    latestIncoming: Number(incoming?.id || 0), incomingChat: Number(incoming?.chatId || 0),
    latestReceived: Number(latestReceived?.id || 0),
  };
}
