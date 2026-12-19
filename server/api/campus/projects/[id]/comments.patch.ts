import { projectSocialDb, publicProject } from '../../../../utils/project-social';
export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const project = publicProject(getRouterParam(event,'id') || '');
  const input = await readBody(event);
  const db = projectSocialDb();
  const comment = db.prepare('SELECT * FROM campus_project_comments WHERE id=? AND project_id=? AND deleted_at IS NULL').get(Number(input?.id) || -1, project.id);
  if (!comment) throw createError({ statusCode:404, statusMessage:'Comment not found' });
  const own = account.id === Number(comment.author_id);
  const now = new Date().toISOString();
  if (input.action === 'report') {
    const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
    if (own || !reason || reason.length > 500) throw createError({ statusCode:400, statusMessage:'Invalid report' });
    db.prepare('INSERT OR IGNORE INTO campus_project_reports(comment_id,reporter_id,reason,created_at) VALUES(?,?,?,?)').run(Number(comment.id),account.id,reason,now);
  } else if (input.action === 'edit' && own) {
    requireCampusWriting(account.id);
    const body = typeof input.body === 'string' ? input.body.trim() : '';
    if (!body || body.length > 2000) throw createError({statusCode:400,statusMessage:'Invalid comment'});
    db.prepare('UPDATE campus_project_comments SET body=?, edited_at=? WHERE id=?').run(body,now,Number(comment.id));
  } else if (input.action === 'delete' && (own || account.role === 'admin' || account.id === project.owner)) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE campus_project_comments SET deleted_at=? WHERE id=?').run(now,Number(comment.id));
      db.prepare('UPDATE campus_project_reports SET resolved_at=? WHERE comment_id=?').run(now,Number(comment.id));
      if (!own) db.prepare('INSERT INTO audit(actor,action,target) VALUES(?,?,?)').run(account.id,'project_comment_delete',Number(comment.id));
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  } else throw createError({statusCode:403,statusMessage:'Forbidden'});
  return { ok:true };
});
