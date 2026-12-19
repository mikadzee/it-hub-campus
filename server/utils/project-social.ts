import { opportunityDb, opportunities } from './opportunity-store';

export function projectSocialDb() {
  const db = opportunityDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS campus_project_comments (
      id INTEGER PRIMARY KEY, project_id TEXT NOT NULL, author_id INTEGER NOT NULL REFERENCES accounts(id),
      body TEXT NOT NULL, created_at TEXT NOT NULL, edited_at TEXT, deleted_at TEXT,
      request_id TEXT NOT NULL, UNIQUE(project_id, author_id, request_id)
    );
    CREATE INDEX IF NOT EXISTS campus_project_comments_thread ON campus_project_comments(project_id, id);
    CREATE TABLE IF NOT EXISTS campus_project_reports (
      comment_id INTEGER NOT NULL REFERENCES campus_project_comments(id), reporter_id INTEGER NOT NULL REFERENCES accounts(id),
      reason TEXT NOT NULL, created_at TEXT NOT NULL, resolved_at TEXT, PRIMARY KEY(comment_id, reporter_id)
    );
    CREATE TABLE IF NOT EXISTS campus_project_likes (
      project_id TEXT NOT NULL, account_id INTEGER NOT NULL REFERENCES accounts(id), PRIMARY KEY(project_id, account_id)
    );
  `);
  return db;
}

export function publicProject(id: string) {
  const project = opportunities('projects').find(item => item.id === id && !item.hidden && !['Черновик', 'На модерации', 'Отклонена', 'Архив'].includes(item.status ?? ''));
  if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' });
  return project;
}
