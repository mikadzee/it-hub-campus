import { notifyFollowers } from '../../../utils/campus-follows';
import { notifyOpportunity, opportunityDb } from '../../../utils/opportunity-store';

export default defineEventHandler(async event => {
  const account = requireCampusModerator(event);
  const input = await readBody(event);
  const id = typeof input?.id === 'string' ? input.id : '';
  const status = input?.status;
  const response = typeof input?.response === 'string' ? input.response.trim() : '';
  if (!id || id.length > 100 || !['Опубликована', 'Отклонена'].includes(status) || response.length > 3000
    || (status === 'Отклонена' && !response)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid decision' });
  }
  const db = opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const current = db.prepare("SELECT owner,payload FROM campus_opportunities WHERE id=? AND catalog='initiatives' AND archived=0").get(id);
    const record = current ?? db.prepare("SELECT owner,payload FROM content WHERE id=? AND kind='ideas' AND hidden=0").get(id);
    if (!record) throw createError({ statusCode: 404, statusMessage: 'Idea not found' });
    const data = JSON.parse(String(record.payload));
    if (data.status !== 'На модерации') throw createError({ statusCode: 409, statusMessage: 'Idea already reviewed' });
    const payload = JSON.stringify({ ...data, status, response });
    if (current) db.prepare("UPDATE campus_opportunities SET payload=? WHERE id=? AND catalog='initiatives'").run(payload, id);
    else db.prepare("UPDATE content SET payload=? WHERE id=? AND kind='ideas'").run(payload, id);
    db.prepare('INSERT INTO campus_initiative_history(entry_id,status,created_at) VALUES (?,?,?)')
      .run(id, status, new Date().toISOString());
    db.prepare('INSERT INTO audit(actor,action,target) VALUES (?,?,?)')
      .run(account.id, status === 'Опубликована' ? 'idea_publish' : 'idea_reject', record.owner!);
    if (Number(record.owner) !== account.id) {
      notifyOpportunity(Number(record.owner), 'Решение по идее «' + data.title + '»', 'initiatives', id);
    }
    if (status === 'Опубликована') notifyFollowers(Number(record.owner), 'initiatives', id, String(data.title));
    recordCampusModeration(account.id, status === 'Опубликована' ? 'idea_publish' : 'idea_reject', 'idea', id, response || String(data.title));
    db.exec('COMMIT');
    return { status };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
