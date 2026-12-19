import { projectSocialDb } from '../../../utils/project-social';
export default defineEventHandler(event=>{
 requireCampusModerator(event);
 return projectSocialDb().prepare(`
 SELECT r.comment_id AS id,r.reporter_id AS reporterId,r.reason,r.created_at AS createdAt,c.project_id AS projectId,c.body,a.name
 FROM campus_project_reports r JOIN campus_project_comments c ON c.id=r.comment_id
 JOIN accounts a ON a.id=c.author_id WHERE r.resolved_at IS NULL AND c.deleted_at IS NULL ORDER BY r.created_at DESC LIMIT 100
 `).all();
});
