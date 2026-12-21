import { discussionTables } from '../../../utils/opportunity-discussion';
import { projectSocialDb } from '../../../utils/project-social';
export default defineEventHandler(event=>{
 requireCampusModerator(event);
 const db = projectSocialDb();
 const query = (catalog: 'projects' | 'events') => {
   const { comments, reports, scope } = discussionTables(catalog);
   return `SELECT '${catalog}' AS catalog, r.comment_id AS id, r.reporter_id AS reporterId,
     r.reason, r.created_at AS createdAt, c.${scope} AS projectId, c.body, a.name
     FROM ${reports} r JOIN ${comments} c ON c.id=r.comment_id
     JOIN accounts a ON a.id=c.author_id WHERE r.resolved_at IS NULL AND c.deleted_at IS NULL`;
 };
 return db.prepare(query('projects') + ' UNION ALL ' + query('events') + ' ORDER BY createdAt DESC LIMIT 100').all();
});
