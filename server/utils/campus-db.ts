import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import type { H3Event } from 'h3';
import { canModerate, type CampusRole } from '../../shared/campus-roles.ts';

type Account = { id: number; email: string; name: string; role: CampusRole; city: string; college: string; group_name: string; profile: string; password_hash: string; blocked: number; moderator: number; event_organizer: number };
let database: DatabaseSync | undefined;
const exampleLocations: Record<string, Record<string, string[]>> = {
  Москва: { ITHub: ['Группа 1', 'Группа 2', 'Группа 3'] },
  Ставрополь: { ITHub: ['Группа 4', 'Группа 5'] },
  'Санкт-Петербург': { ITHub: ['Группа 6', 'Группа 7'] },
};

export function campusDb() {
  if (database) return database;
  const path = resolve(process.env.ITHUB_DB_PATH || '.data/campus.sqlite');
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student','admin')),
      city TEXT NOT NULL DEFAULT '', college TEXT NOT NULL DEFAULT '', group_name TEXT NOT NULL DEFAULT '',
      profile TEXT NOT NULL DEFAULT '{}', password_hash TEXT NOT NULL, blocked INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS campus_profile_avatars (
      account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
      image BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS campus_follows (
      follower_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (follower_id, author_id),
      CHECK (follower_id <> author_id)
    );
    CREATE INDEX IF NOT EXISTS campus_follows_author ON campus_follows(author_id, follower_id);
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS study_groups (
      city TEXT NOT NULL, college TEXT NOT NULL, name TEXT NOT NULL,
      PRIMARY KEY (city, college, name)
    );
    CREATE TABLE IF NOT EXISTS content (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('events','ideas','projects')),
      owner INTEGER NOT NULL REFERENCES accounts(id), payload TEXT NOT NULL,
      hidden INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS social_posts (
      id INTEGER PRIMARY KEY, author_id INTEGER NOT NULL REFERENCES accounts(id),
      body TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS social_reactions (
      post_id INTEGER NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
      account_id INTEGER NOT NULL REFERENCES accounts(id),
      PRIMARY KEY (post_id, account_id)
    );
    CREATE TABLE IF NOT EXISTS social_comments (
      id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES accounts(id), body TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS social_comments_post ON social_comments(post_id, id);
    CREATE TABLE IF NOT EXISTS direct_chats (
      id INTEGER PRIMARY KEY,
      user_a INTEGER NOT NULL REFERENCES accounts(id),
      user_b INTEGER NOT NULL REFERENCES accounts(id),
      read_a INTEGER NOT NULL DEFAULT 0,
      read_b INTEGER NOT NULL DEFAULT 0,
      UNIQUE (user_a, user_b),
      CHECK (user_a < user_b)
    );
    CREATE INDEX IF NOT EXISTS direct_chats_user_b ON direct_chats(user_b);
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY,
      chat_id INTEGER NOT NULL REFERENCES direct_chats(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES accounts(id),
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS chat_messages_chat ON chat_messages(chat_id, id);
    CREATE INDEX IF NOT EXISTS chat_messages_author ON chat_messages(author_id, created_at);
    CREATE TABLE IF NOT EXISTS discussion_categories (
      slug TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL,
      icon TEXT NOT NULL, accent TEXT NOT NULL, position INTEGER NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1, rules TEXT NOT NULL DEFAULT ''
    );
    INSERT OR IGNORE INTO discussion_categories VALUES
      ('campus', 'Жизнь кампуса', 'Идеи для колледжа и студенческие инициативы', 'icon-users', 'sage', 10, 1, ''),
      ('development', 'Разработка', 'Код, инструменты и помощь с проектами', 'icon-folder', 'lilac', 20, 1, ''),
      ('design', 'Дизайн', 'Интерфейсы, обратная связь и портфолио', 'icon-idea', 'peach', 30, 1, ''),
      ('study', 'Учёба', 'Группы, подготовка и полезные материалы', 'icon-calendar', 'sage', 40, 1, '');
    CREATE TABLE IF NOT EXISTS community_members (
      slug TEXT NOT NULL REFERENCES discussion_categories(slug),
      city TEXT NOT NULL,
      account_id INTEGER NOT NULL REFERENCES accounts(id),
      PRIMARY KEY (slug, city, account_id)
    );
    CREATE TABLE IF NOT EXISTS idea_comments (
      id INTEGER PRIMARY KEY,
      idea_id TEXT NOT NULL,
      author_id INTEGER NOT NULL REFERENCES accounts(id),
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idea_comments_thread ON idea_comments(idea_id, id);
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY, actor INTEGER NOT NULL REFERENCES accounts(id),
      action TEXT NOT NULL, target INTEGER NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  if (!db.prepare('PRAGMA table_info(campus_follows)').all().some(column => column.name === 'muted')) {
    db.exec('ALTER TABLE campus_follows ADD COLUMN muted INTEGER NOT NULL DEFAULT 0');
  }
  const accountColumns = db.prepare('PRAGMA table_info(accounts)').all();
  if (!accountColumns.some(column => column.name === 'moderator')) {
    db.exec('ALTER TABLE accounts ADD COLUMN moderator INTEGER NOT NULL DEFAULT 0 CHECK(moderator IN (0,1))');
  }
  if (!accountColumns.some(column => column.name === 'event_organizer')) {
    db.exec('ALTER TABLE accounts ADD COLUMN event_organizer INTEGER NOT NULL DEFAULT 0 CHECK(event_organizer IN (0,1))');
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS campus_write_restrictions (
      account_id INTEGER PRIMARY KEY REFERENCES accounts(id),
      actor_id INTEGER NOT NULL REFERENCES accounts(id),
      reason TEXT NOT NULL,
      expires_at INTEGER,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS campus_moderation_log (
      id INTEGER PRIMARY KEY,
      actor_id INTEGER NOT NULL REFERENCES accounts(id),
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS campus_moderation_log_target ON campus_moderation_log(target_type,target_id,id);
  `);
  if (!accountColumns.some(column => column.name === 'joined_at')) {
    db.exec('ALTER TABLE accounts ADD COLUMN joined_at TEXT');
  }
  if (!db.prepare('PRAGMA table_info(chat_messages)').all().some(column => column.name === 'request_id')) {
    db.exec('ALTER TABLE chat_messages ADD COLUMN request_id TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS chat_messages_request ON chat_messages(chat_id,author_id,request_id) WHERE request_id IS NOT NULL');
  if (!db.prepare('PRAGMA table_info(community_members)').all().some(column => column.name === 'notifications')) {
    db.exec('ALTER TABLE community_members ADD COLUMN notifications INTEGER NOT NULL DEFAULT 0 CHECK(notifications IN (0,1))');
  }
  const messageColumns = db.prepare('PRAGMA table_info(chat_messages)').all();
  if (!messageColumns.some(column => column.name === 'kind')) db.exec("ALTER TABLE chat_messages ADD COLUMN kind TEXT NOT NULL DEFAULT 'text'");
  db.exec(`CREATE TABLE IF NOT EXISTS chat_photos (message_id INTEGER PRIMARY KEY REFERENCES chat_messages(id) ON DELETE CASCADE, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS community_messages (id INTEGER PRIMARY KEY, slug TEXT NOT NULL REFERENCES discussion_categories(slug), city TEXT NOT NULL, author_id INTEGER NOT NULL REFERENCES accounts(id), body TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS community_messages_thread ON community_messages(slug,city,id);
    CREATE INDEX IF NOT EXISTS community_messages_author ON community_messages(author_id,created_at);`);
  for (const table of ['chat_messages', 'community_messages']) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all();
    const additions = {
      reply_to: 'INTEGER',
      edited_at: 'TEXT',
      deleted: 'INTEGER NOT NULL DEFAULT 0',
      revision: 'INTEGER NOT NULL DEFAULT 0',
    };
    for (const [name, definition] of Object.entries(additions)) {
      if (!columns.some(column => column.name === name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
    }
  }
  const memberColumns = db.prepare('PRAGMA table_info(community_members)').all();
  if (!memberColumns.some(column => column.name === 'pinned_at')) {
    db.exec('ALTER TABLE community_members ADD COLUMN pinned_at TEXT');
  }
  if (!memberColumns.some(column => column.name === 'read_id')) {
    db.exec(`
      BEGIN IMMEDIATE;
      ALTER TABLE community_members ADD COLUMN read_id INTEGER NOT NULL DEFAULT 0;
      UPDATE community_members AS j SET read_id = coalesce(
        (SELECT max(m.id) FROM community_messages m WHERE m.slug=j.slug AND m.city=j.city), 0);
      COMMIT;
    `);
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS direct_chat_preferences (
      chat_id INTEGER NOT NULL REFERENCES direct_chats(id) ON DELETE CASCADE,
      account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      muted INTEGER NOT NULL DEFAULT 0 CHECK(muted IN (0,1)),
      pinned_at TEXT,
      PRIMARY KEY(chat_id, account_id)
    );
    CREATE INDEX IF NOT EXISTS direct_chat_preferences_account ON direct_chat_preferences(account_id);
    CREATE INDEX IF NOT EXISTS community_members_account ON community_members(account_id);
  `);
  const commentColumns = db.prepare('PRAGMA table_info(idea_comments)').all();
  if (!commentColumns.some(column => column.name === 'parent_id')) {
    db.exec('ALTER TABLE idea_comments ADD COLUMN parent_id INTEGER REFERENCES idea_comments(id)');
  }
  if (!commentColumns.some(column => column.name === 'edited_at')) {
    db.exec('ALTER TABLE idea_comments ADD COLUMN edited_at TEXT');
  }
  if (!commentColumns.some(column => column.name === 'deleted')) {
    db.exec('ALTER TABLE idea_comments ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0');
  }
  // Populate an empty registration directory once. Administrators can remove
  // this explicitly labelled example without it reappearing on the next boot.
  if (process.env.ITHUB_PUBLIC_DEMO !== '1' && !(import.meta.dev && process.env.ITHUB_DEMO === '1')) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS campus_data_migrations (name TEXT PRIMARY KEY);
      BEGIN IMMEDIATE;
      INSERT INTO study_groups (city, college, name)
        SELECT 'Демо-город', 'Демо ITHub', 'Демо-группа'
        WHERE NOT EXISTS (SELECT 1 FROM campus_data_migrations WHERE name = 'empty-directory-demo-v1')
          AND NOT EXISTS (SELECT 1 FROM study_groups);
      INSERT OR IGNORE INTO campus_data_migrations (name) VALUES ('empty-directory-demo-v1');
      COMMIT;
    `);
  }
  if (import.meta.dev && process.env.ITHUB_DEMO === '1') {
    if (!process.env.ITHUB_DB_PATH || !process.env.ITHUB_DEMO_PASSWORD || process.env.ITHUB_DEMO_PASSWORD.length < 12) {
      throw new Error('Demo requires an isolated database path and a password of at least 12 characters');
    }
    const addGroup = db.prepare('INSERT OR IGNORE INTO study_groups VALUES (?, ?, ?)');
    for (const [city, colleges] of Object.entries(exampleLocations)) {
      for (const [college, groups] of Object.entries(colleges)) {
        for (const group of groups) addGroup.run(city, college, group);
      }
    }
    const add = db.prepare('INSERT OR IGNORE INTO accounts (email, name, role, city, college, group_name, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)');
    add.run('student@example.test', 'Демо Студент', 'student', 'Ставрополь', 'ITHub', 'Группа 4', passwordHash(process.env.ITHUB_DEMO_PASSWORD));
    add.run('admin@example.test', 'Демо Администратор', 'admin', '', '', '', passwordHash(process.env.ITHUB_DEMO_PASSWORD));
  }
  database = db;
  return db;
}

export function campusLocations() {
  const groups = campusDb().prepare('SELECT city, college, name FROM study_groups ORDER BY city, college, name').all();
  const result: Record<string, Record<string, string[]>> = Object.create(null);
  for (const group of groups) {
    const colleges = result[String(group.city)] ??= Object.create(null);
    const names = colleges[String(group.college)] ??= [];
    names.push(String(group.name));
  }
  return result;
}

export function passwordHash(password: string) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}

export function passwordMatches(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return !!salt && !!hash && timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(password, salt, 64));
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const cookieName = import.meta.dev ? 'campus_session' : '__Host-campus_session';
const maxAge = 60 * 60 * 24 * 7;

export function startCampusSession(event: H3Event, id: number) {
  const token = randomBytes(32).toString('hex');
  const db = campusDb();
  const previous = getCookie(event, cookieName);
  if (previous) db.prepare('DELETE FROM sessions WHERE token = ?').run(hashToken(previous));
  db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hashToken(token), id, Date.now() + maxAge * 1000);
  setCookie(event, cookieName, token, { httpOnly: true, sameSite: 'strict', secure: !import.meta.dev, path: '/', maxAge });
}

export function endCampusSession(event: H3Event) {
  const token = getCookie(event, cookieName);
  if (token) campusDb().prepare('DELETE FROM sessions WHERE token = ?').run(hashToken(token));
  deleteCookie(event, cookieName, { path: '/', secure: !import.meta.dev });
}

function effectiveAccount(account: Account | undefined) {
  if (account?.role === 'student' && account.moderator) return { ...account, role: 'moderator' as const };
  if (account?.role === 'student' && account.event_organizer) return { ...account, role: 'organizer' as const };
  return account;
}

export function accountByEmail(email: string) {
  return effectiveAccount(campusDb().prepare('SELECT * FROM accounts WHERE email = ?').get(email) as Account | undefined);
}

export function currentAccount(event: H3Event) {
  const token = getCookie(event, cookieName);
  if (!token) return;
  return effectiveAccount(campusDb().prepare(`
    SELECT accounts.* FROM accounts JOIN sessions ON accounts.id = sessions.account_id
    WHERE sessions.token = ? AND sessions.expires > ? AND accounts.blocked = 0
  `).get(hashToken(token), Date.now()) as Account | undefined);
}

export function requireCampusAccount(event: H3Event, admin = false) {
  const account = currentAccount(event);
  if (!account) throw createError({ statusCode: 401, statusMessage: 'Sign in required' });
  if (admin && account.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  return account;
}

export function requireCampusModerator(event: H3Event) {
  const account = requireCampusAccount(event);
  if (!canModerate(account.role)) throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  return account;
}

export function visibleAccount(account: Account) {
  return { ...JSON.parse(account.profile), id: account.id, email: account.email, name: account.name, role: account.role, city: account.city, college: account.college, group: account.group_name };
}
