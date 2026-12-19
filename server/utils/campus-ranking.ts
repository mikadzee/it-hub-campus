import { projectSocialDb } from './project-social';
import { opportunities } from './opportunity-store';

export function rankCampusProjects(city: string) {
  const db = projectSocialDb();
  const projects = opportunities('projects').filter(item => !item.hidden && !item.demo
    && !['Черновик', 'На модерации', 'Отклонена', 'Архив'].includes(item.status ?? '')
    && (!city || item.city === city || !item.city));
  const score = db.prepare(`
    SELECT
      (SELECT count(*) FROM campus_project_likes l JOIN accounts a ON a.id=l.account_id WHERE l.project_id=:id AND a.blocked=0 AND l.account_id<>:owner) AS likes,
      (SELECT count(DISTINCT c.author_id) FROM campus_project_comments c JOIN accounts a ON a.id=c.author_id WHERE c.project_id=:id AND c.deleted_at IS NULL AND a.blocked=0 AND c.author_id<>:owner) AS commenters,
      (SELECT count(*) FROM campus_participation p JOIN accounts a ON a.id=p.account_id WHERE p.catalog='projects' AND p.entry_id=:id AND p.action='apply' AND p.status='accepted' AND a.blocked=0 AND p.account_id<>:owner) AS members
  `);
  return projects.map(project => {
    const row = score.get({ id: project.id, owner: project.owner ?? -1 })!;
    const likes = Number(row.likes), commenters = Number(row.commenters), members = Number(row.members);
    return { project, likes, commenters, members, score: likes * 2 + commenters * 3 + members * 5 };
  }).sort((a,b) => b.score - a.score || a.project.title.localeCompare(b.project.title, 'ru') || a.project.id.localeCompare(b.project.id))
    .map((item, index) => ({ ...item, rank: item.score > 0 ? index + 1 : null }));
}
