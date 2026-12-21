import { campusCatalogs, campusPath, type CampusCatalog, type CampusOpportunity } from '#shared/opportunities';
import { createError } from 'h3';
import { campusDb } from './campus-db';
import { contentRows } from './campus-content';
import { campusFixtures } from './opportunity-fixtures';

export const campusAlertPaths = `(path LIKE '/profile/%' OR path LIKE '/events/%' OR path LIKE '/projects/%' OR path LIKE '/ideas/%' OR path LIKE '/initiatives/%' OR path IN ('/friends','/settings','/events') OR path LIKE '/communities?topic=%')`;

export function opportunityDb() {
  const db = campusDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS campus_opportunities (
      id TEXT PRIMARY KEY, catalog TEXT NOT NULL, owner INTEGER NOT NULL REFERENCES accounts(id),
      payload TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS campus_participation (
      catalog TEXT NOT NULL, entry_id TEXT NOT NULL, account_id INTEGER NOT NULL REFERENCES accounts(id),
      action TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY (catalog, entry_id, account_id, action)
    );
    CREATE TABLE IF NOT EXISTS campus_notifications (
      id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id), title TEXT NOT NULL,
      path TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT
    );
    CREATE TABLE IF NOT EXISTS campus_follow_publications (
      catalog TEXT NOT NULL, entry_id TEXT NOT NULL, PRIMARY KEY(catalog, entry_id)
    );
    CREATE TABLE IF NOT EXISTS campus_initiative_history (
      id INTEGER PRIMARY KEY, entry_id TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
    );
  `);
  if (!db.prepare('PRAGMA table_info(campus_notifications)').all().some(column => column.name === 'actor_id')) {
    db.exec('ALTER TABLE campus_notifications ADD COLUMN actor_id INTEGER REFERENCES accounts(id)');
  }
  return db;
}

export function opportunityCatalog(value: unknown): CampusCatalog {
  const catalog = campusCatalogs.find(item => item === value);
  if (!catalog) throw createError({ statusCode: 404, statusMessage: 'Catalog not found' });
  return catalog;
}

export function opportunities(catalog: CampusCatalog, manage = false): CampusOpportunity[] {
  const db = opportunityDb();
  const bare = db.prepare(`
    SELECT catalog.id, catalog.owner, catalog.payload, catalog.archived, accounts.name AS author, json_extract(accounts.profile,'$.avatar') AS authorAvatar
    FROM campus_opportunities AS catalog JOIN accounts ON accounts.id = catalog.owner
    WHERE catalog.catalog = ? AND ((archived = 0 AND accounts.blocked = 0) OR ? = 1) ORDER BY catalog.rowid DESC
  `).all(catalog, Number(manage)).map(row => ({
    ...JSON.parse(String(row.payload)), id: String(row.id), owner: Number(row.owner),
    hidden: Boolean(row.archived), author: String(row.author), authorAvatar:String(row.authorAvatar||''),
  })) as CampusOpportunity[];
  const legacyKind = catalog === 'initiatives' ? 'ideas' : catalog;
  const legacy = legacyKind === 'ideas' || legacyKind === 'projects' || legacyKind === 'events' ? contentRows(legacyKind, manage) : [];
  const fixtures = !manage && import.meta.dev && process.env.ITHUB_DEMO === '1' ? campusFixtures(catalog) : [];
  const counters = db.prepare(`
    SELECT entry_id, action, count(*) AS total FROM campus_participation WHERE catalog = ?
    AND status IN ('active', 'accepted') AND action IN ('register', 'vote', 'join') GROUP BY entry_id, action
  `).all(catalog);
  const counts = new Map(counters.map(row => [String(row.entry_id) + ':' + String(row.action), Number(row.total)]));
  const result = [...bare, ...legacy, ...fixtures] as CampusOpportunity[];
  return result.map(item => ({
    ...item, city: item.city ?? '', tags: Array.isArray(item.tags) ? item.tags : [],
    status: item.status ?? (catalog === 'initiatives' ? 'Опубликована' : undefined),
    past: item.startsAt ? Date.parse(item.startsAt) < Date.now() : !!item.past,
    time: item.startsAt && !item.time ? new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }).format(new Date(item.startsAt)) : item.time,
    participants: counts.get(item.id + (catalog === 'clubs' ? ':join' : ':register')) ?? 0,
    support: counts.get(item.id + ':vote') ?? 0,
  }));
}

export function notifyOpportunity(user: number, title: string, catalog: CampusCatalog, id: string, anchor?: string, actorId?: number) {
  const db = opportunityDb();
  const account = db.prepare('SELECT profile FROM accounts WHERE id = ?').get(user);
  if (account && JSON.parse(String(account.profile)).opportunityAlerts === false) return;
  db.prepare('INSERT INTO campus_notifications (account_id,title,path,created_at,actor_id) VALUES (?,?,?,?,?)')
    .run(user, title, campusPath(catalog, id) + (anchor ? '#' + encodeURIComponent(anchor) : ''), new Date().toISOString(), actorId ?? null);
}
