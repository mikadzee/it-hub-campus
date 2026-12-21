
export default defineEventHandler(event => {
  const actor = requireCampusModerator(event);
  const query = getQuery(event);
  const id = typeof query.id === 'string' && /^\d+$/.test(query.id) ? Number(query.id) : null;
  const term = typeof query.q === 'string' ? query.q.trim().slice(0, 100).toLocaleLowerCase('ru') : '';
  const limited = query.restricted === '1';
  const db = campusDb();
  const accounts = db.prepare(`
    SELECT a.id, a.name, a.city, a.role, a.moderator, a.event_organizer AS organizer, a.blocked,
      r.reason, r.expires_at AS expiresAt
    FROM accounts a LEFT JOIN campus_write_restrictions r
    ON r.account_id=a.id AND (r.expires_at IS NULL OR r.expires_at>:now)
    WHERE (:id IS NULL OR a.id=:id) AND (:limited=0 OR r.account_id IS NOT NULL)
    ORDER BY r.account_id IS NOT NULL DESC, a.id DESC
  `).all({ id, now: Date.now(), limited: Number(limited) });
  return accounts.filter(row => !term || [row.id, row.name, row.city].join(' ').toLocaleLowerCase('ru').includes(term))
    .slice(0, 60).map(row => ({
      id: Number(row.id), name: row.name, city: row.city, blocked: Boolean(row.blocked),
      role: row.role === 'admin' ? 'admin' : row.moderator ? 'moderator' : row.organizer ? 'organizer' : 'student',
      restriction: typeof row.reason === 'string' ? { reason: row.reason, expiresAt: row.expiresAt } : null,
      canManage: actor.id !== row.id && row.role !== 'admin' && (!row.moderator || actor.role === 'admin'),
    }));
});
