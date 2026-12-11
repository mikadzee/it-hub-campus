export default defineEventHandler(event => {
  endCampusSession(event);
  return { ok: true };
});
