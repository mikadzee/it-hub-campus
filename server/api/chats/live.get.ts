import { createEventStream } from 'h3';
import { campusLiveState } from '../../utils/campus-live-state';

export default defineEventHandler(event => {
  const { id } = requireCampusAccount(event);
  setResponseHeader(event, 'X-Accel-Buffering', 'no');
  const stream = createEventStream(event);
  const started = Date.now();
  let active = true;
  let previous = '';
  let heartbeat = started;
  let timer: ReturnType<typeof setInterval>;
  let running = false;
  async function update() {
    if (!active || running) return;
    running = true;
    try {
      if (Date.now() - started > 55_000 || currentAccount(event)?.id !== id) {
        active = false;
        clearInterval(timer);
        await stream.close();
        return;
      }
      const next = JSON.stringify(campusLiveState(id));
      if (next !== previous) {
        previous = next;
        await stream.push({ event: 'changed', data: next });
      }
      if (Date.now() - heartbeat >= 15_000) {
        heartbeat = Date.now();
        await stream.push({ event: 'heartbeat', data: '{}' });
      }
    } catch {
      active = false;
      clearInterval(timer);
      await stream.close().catch(() => undefined);
    } finally { running = false; }
  }
  timer = setInterval(update, 1000);
  stream.onClosed(() => { active = false; clearInterval(timer); });
  const response = stream.send();
  void update();
  return response;
});
