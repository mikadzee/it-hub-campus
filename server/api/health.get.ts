export default defineEventHandler(() => {
  const db = campusDb();
  db.prepare('SELECT 1').get();
  if (process.env.ITHUB_PUBLIC_DEMO === '1') {
    const seedTable = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'campus_demo_seed'").get();
    if (!seedTable || !db.prepare('SELECT id FROM campus_demo_seed WHERE id = 1').get()) {
      throw createError({ statusCode: 503, statusMessage: 'Demo database is not initialized' });
    }
  }
  return { ok: true };
});
