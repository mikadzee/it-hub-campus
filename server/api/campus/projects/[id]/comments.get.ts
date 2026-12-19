import { projectSocialDb, publicProject } from '../../../../utils/project-social';
export default defineEventHandler(event => {
  const id = getRouterParam(event, 'id') || '';
  const project = publicProject(id);
  const account = currentAccount(event);
  const db = projectSocialDb();
  const after = Math.max(0, Number(getQuery(event).after) || 0);
  const rows = db.prepare(`
    SELECT c.id, c.author_id AS authorId, json_extract(a.profile,'$.avatar') AS avatar, a.name, c.body, c.created_at AS createdAt, c.edited_at AS editedAt
    FROM campus_project_comments c JOIN accounts a ON a.id=c.author_id
    WHERE c.project_id=? AND c.deleted_at IS NULL AND a.blocked=0 AND c.id>? ORDER BY c.id LIMIT 51
  `).all(id, after);
  const liked = account ? !!db.prepare('SELECT 1 FROM campus_project_likes WHERE project_id=? AND account_id=?').get(id, account.id) : false;
  return { comments: rows.slice(0,50), more: rows.length > 50, liked, canModerate: !!account && (account.role === 'admin' || account.id === project.owner) };
});
