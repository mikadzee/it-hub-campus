import { createEventStream } from 'h3';

export default defineEventHandler(event => {
  const { id } = requireCampusAccount(event);
  const db = campusDb();
  const snapshot = db.prepare(`
    SELECT coalesce(max(m.id), 0) AS latest, count(DISTINCT c.id) AS chats
    FROM direct_chats c LEFT JOIN chat_messages m ON c.id = m.chat_id
    WHERE c.user_a = ? OR c.user_b = ?
  `);
  const reads = db.prepare('SELECT coalesce(sum(read_a + read_b), 0) AS total FROM direct_chats WHERE user_a = ? OR user_b = ?');
  const state = () => JSON.stringify([snapshot.get(id, id), reads.get(id, id)]);
  let previous = state();
  const stream = createEventStream(event);
  const started = Date.now();
  let active = true;
  let heartbeat = started;
  const timer = setInterval(async () => {
    if (!active) return;
    try {
      if (Date.now() - started > 55_000 || currentAccount(event)?.id !== id) {
        active = false;
        clearInterval(timer);
        await stream.close();
        return;
      }
      const next = state();
      if (next !== previous) {
        previous = next;
        await stream.push({ event: 'changed', data: '{}' });
      }
      if (Date.now() - heartbeat >= 15_000) {
        heartbeat = Date.now();
        await stream.push({ event: 'heartbeat', data: '{}' });
      }
    } catch {
      active = false;
      clearInterval(timer);
      await stream.close().catch(() => undefined);
    }
  }, 2000);
  stream.onClosed(() => { active = false; clearInterval(timer); });
  return stream.send();
});
