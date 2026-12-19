export default defineEventHandler(event => {
  requireCampusModerator(event);
  const query = getQuery(event);
  const before = query.before === undefined ? Number.MAX_SAFE_INTEGER : Number(query.before);
  if (!Number.isSafeInteger(before) || before < 1) throw createError({ statusCode: 400, statusMessage: 'Invalid cursor' });
  const rows = campusDb().prepare(`
    SELECT l.id,l.action,l.target_type AS targetType,l.target_id AS targetId,l.details,
      actor.name AS actor, target.name AS targetName, l.created_at AS createdAt
    FROM campus_moderation_log l JOIN accounts actor ON actor.id=l.actor_id
    LEFT JOIN accounts target ON l.target_type='account' AND target.id=CAST(l.target_id AS INTEGER)
    WHERE l.id<? ORDER BY l.id DESC LIMIT 51
  `).all(before);
  return { entries: rows.slice(0, 50), hasOlder: rows.length > 50 };
});
