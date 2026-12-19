import { notifyOpportunity } from '../../../../utils/opportunity-store';
import { projectSocialDb, publicProject } from '../../../../utils/project-social';
export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  requireCampusWriting(account.id);
  const id = getRouterParam(event, 'id') || '';
  const project = publicProject(id);
  const input = await readBody(event);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  const requestId = typeof input?.requestId === 'string' ? input.requestId : '';
  if (!body || body.length > 2000 || !/^[a-zA-Z0-9-]{8,80}$/.test(requestId)) throw createError({ statusCode: 400, statusMessage: 'Invalid comment' });
  const db = projectSocialDb();
  const existing = db.prepare('SELECT id FROM campus_project_comments WHERE project_id=? AND author_id=? AND request_id=?').get(id, account.id, requestId);
  if (existing) return existing;
  const recent = db.prepare('SELECT count(*) AS total FROM campus_project_comments WHERE author_id=? AND created_at>=?').get(account.id, new Date(Date.now()-60000).toISOString());
  if (Number(recent?.total) >= 5) throw createError({ statusCode: 429, statusMessage: 'Too many comments' });
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db.prepare('INSERT INTO campus_project_comments(project_id,author_id,body,created_at,request_id) VALUES(?,?,?,?,?)').run(id,account.id,body,new Date().toISOString(),requestId);
    if (project.owner && project.owner !== account.id) notifyOpportunity(project.owner, account.name + ' комментирует проект «' + project.title + '»', 'projects', id);
    db.exec('COMMIT');
    return { id: Number(result.lastInsertRowid) };
  } catch (error) { db.exec('ROLLBACK'); throw error; }
});
