export default defineEventHandler(async event => {
  const admin = requireCampusAccount(event, true);
  const body = await readBody(event);
  if (!Number.isSafeInteger(body?.id) || typeof body?.blocked !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid update' });
  }
  const db = campusDb();
  db.exec('BEGIN');
  try {
    const changed = db.prepare("UPDATE accounts SET blocked = ? WHERE id = ? AND role = 'student'").run(Number(body.blocked), body.id);
    if (!changed.changes) throw createError({ statusCode: 404, statusMessage: 'Student not found' });
    if (body.blocked) db.prepare('DELETE FROM sessions WHERE account_id = ?').run(body.id);
    db.prepare('INSERT INTO audit (actor, action, target) VALUES (?, ?, ?)').run(admin.id, body.blocked ? 'block' : 'unblock', body.id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { ok: true };
});
