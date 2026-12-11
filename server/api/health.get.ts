export default defineEventHandler(() => {
  campusDb().prepare('SELECT 1').get();
  return { ok: true };
});
