import { projectSocialDb, publicProject } from '../../../../utils/project-social';
export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const project = publicProject(getRouterParam(event,'id') || '');
  const input = await readBody(event);
  if (typeof input?.active !== 'boolean' || account.id === project.owner) throw createError({statusCode:400,statusMessage:'Invalid reaction'});
  const db = projectSocialDb();
  if (input.active) db.prepare('INSERT OR IGNORE INTO campus_project_likes VALUES(?,?)').run(project.id,account.id);
  else db.prepare('DELETE FROM campus_project_likes WHERE project_id=? AND account_id=?').run(project.id,account.id);
  return {ok:true};
});
