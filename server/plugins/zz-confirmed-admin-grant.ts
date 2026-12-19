import { campusDb } from '../utils/campus-db';
import { recordCampusModeration } from '../utils/campus-moderation';

export default defineNitroPlugin(() => {
  if (
    process.env.ITHUB_PUBLIC_DEMO !== '1' ||
    process.env.RAILWAY_SERVICE_ID !== '195ced3f-46bc-403b-b6b5-b692a9432d5f' ||
    process.env.ITHUB_DB_PATH !== '/data/demo.sqlite'
  ) return;

  const db = campusDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const target = db.prepare(`
      SELECT role FROM accounts
      WHERE id = ? AND city = ? AND college = ? AND blocked = 0
        AND json_extract(profile, '$.avatar') = ?
    `).get(8, 'Ставрополь', 'Демо ITHub', 'crab');
    if (!target) throw new Error('The confirmed account does not match the deployed database');

    if (target.role === 'student') {
      const operator = db.prepare('SELECT id FROM accounts WHERE email = ? AND role = ?')
        .get('admin@campus.example.test', 'admin');
      if (!operator) throw new Error('The demo administrator is missing');
      db.prepare('UPDATE accounts SET role = ?, moderator = 1 WHERE id = ?').run('admin', 8);
      db.prepare('INSERT INTO audit (actor, action, target) VALUES (?, ?, ?)')
        .run(Number(operator.id), 'admin_grant_railway', 8);
      recordCampusModeration(Number(operator.id), 'admin_grant', 'account', 8, 'Подтверждённое назначение владельцем демоверсии');
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
