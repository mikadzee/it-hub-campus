import { discussionTables } from '../../../utils/opportunity-discussion';
import { projectSocialDb } from '../../../utils/project-social';
export default defineEventHandler(async event=>{
 const account=requireCampusModerator(event);
 const input=await readBody(event);
 const id=Number(input?.id);
 if(!Number.isSafeInteger(id)||!['dismiss','delete'].includes(input?.action))throw createError({statusCode:400,statusMessage:'Invalid moderation action'});
 const catalog = input.catalog === 'events' ? 'events' : 'projects';
 const { reports, comments } = discussionTables(catalog);
 const db=projectSocialDb();
 if(!db.prepare(`SELECT 1 FROM ${reports} WHERE comment_id=? AND resolved_at IS NULL`).get(id))throw createError({statusCode:404,statusMessage:'Report not found'});
 const prefix = catalog === 'events' ? 'event' : 'project';
 const now=new Date().toISOString();
 db.exec('BEGIN IMMEDIATE');
 try{
  if(input.action==='delete')db.prepare(`UPDATE ${comments} SET deleted_at=? WHERE id=? AND deleted_at IS NULL`).run(now,id);
  db.prepare(`UPDATE ${reports} SET resolved_at=? WHERE comment_id=?`).run(now,id);
  db.prepare('INSERT INTO audit(actor,action,target) VALUES(?,?,?)').run(account.id,input.action==='delete'?prefix + '_comment_delete':prefix + '_report_dismiss',id);
  recordCampusModeration(account.id, input.action === 'delete' ? prefix + '_comment_delete' : prefix + '_report_dismiss', 'comment', id);
  db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error;}
 return {ok:true};
});
