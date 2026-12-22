import { randomBytes } from 'node:crypto';
import { isAbsolute, dirname, resolve } from 'node:path';
import { campusDb, passwordHash } from '../utils/campus-db';
import { opportunityDb } from '../utils/opportunity-store';

export default defineNitroPlugin(() => {
  if (process.env.ITHUB_PUBLIC_DEMO !== '1') return;
  const path = process.env.ITHUB_DB_PATH;
  if (!path || !isAbsolute(path) || !path.endsWith('/demo.sqlite')) {
    throw new Error('Public demo requires a dedicated absolute path ending in /demo.sqlite');
  }
  if (process.env.RAILWAY_SERVICE_ID) {
    const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
    if (!mount || dirname(resolve(path)) !== resolve(mount)) {
      throw new Error('Mount a persistent Railway volume and place demo.sqlite at its root');
    }
  }

  const db = campusDb();
  opportunityDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec('CREATE TABLE IF NOT EXISTS campus_demo_seed (id INTEGER PRIMARY KEY CHECK(id=1))');
    if (!db.prepare('SELECT id FROM campus_demo_seed WHERE id=1').get()) {
      if (db.prepare('SELECT id FROM accounts LIMIT 1').get()) {
        throw new Error('Public demo must be initialized with an empty database');
      }
      const group = db.prepare('INSERT OR IGNORE INTO study_groups(city,college,name) VALUES (?,?,?)');
      for (const city of ['Ставрополь', 'Москва', 'Санкт-Петербург']) group.run(city, 'Демо ITHub', 'Демо-группа');

      const insert = db.prepare(`INSERT INTO accounts
        (email,name,role,moderator,city,college,group_name,profile,password_hash,joined_at)
        VALUES (?,?,?,?,'Ставрополь','Демо ITHub','Демо-группа',?,?,?)`);
      const timestamp = new Date().toISOString();
      const add = (email: string, name: string, avatar: string, role = 'student', moderator = 0, password?: string) =>
        Number(insert.run(email, name, role, moderator, JSON.stringify({ avatar, directoryVisible: role === 'student' && !moderator }),
          passwordHash(password ?? randomBytes(32).toString('base64url')), timestamp).lastInsertRowid);
      const adminSecret = process.env.ITHUB_DEMO_ADMIN_PASSWORD;
      const modSecret = process.env.ITHUB_DEMO_MODERATOR_PASSWORD;
      const studentSecret = process.env.ITHUB_DEMO_STUDENT_PASSWORD;
      for (const secret of [adminSecret, modSecret, studentSecret]) {
        if (secret !== undefined && (secret.length < 20 || secret.length > 128)) {
          throw new Error('Demo account passwords must have 20 to 128 characters');
        }
      }
      if (new Set([adminSecret, modSecret, studentSecret].filter(Boolean)).size !== [adminSecret, modSecret, studentSecret].filter(Boolean).length) {
        throw new Error('Use different passwords for demo roles');
      }
      const owner = add('student@campus.example.test', 'Лена Орбита · демо', 'spongebob', 'student', 0, studentSecret);
      const peer = add('peer@campus.example.test', 'Илья Маяк · демо', 'patrick');
      if (adminSecret) add('admin@campus.example.test', 'Администратор демо', '', 'admin', 0, adminSecret);
      if (modSecret) add('moderator@campus.example.test', 'Модератор демо', '', 'student', 1, modSecret);

      const entry = db.prepare('INSERT INTO campus_opportunities(id,catalog,owner,payload) VALUES (?,?,?,?)');
      const base = { city: 'Ставрополь', tags: [], createdAt: timestamp };
      entry.run('demo-event-workshop', 'events', owner, JSON.stringify({ ...base,
        title: 'Воркшоп по интерфейсам · демо', category: 'Дизайн', place: 'Учебная демоплощадка',
        description: 'Вымышленное мероприятие для проверки регистрации. Реальной встречи нет.',
        startsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
        photo: '/images/campus-v4/3184325.jpg',
      }));
      entry.run('demo-project-campus-map', 'projects', owner, JSON.stringify({ ...base,
        title: 'Карта кампуса · демо', category: 'Разработка', description: 'Вымышленный проект для проверки заявок.',
        photo: '/images/campus-v4/1181244.jpg', openRole: 'Frontend-разработчик',
      }));
      entry.run('demo-idea-exchange', 'initiatives', peer, JSON.stringify({ ...base,
        title: 'Обмен учебными материалами · демо', category: 'Учёба', categorySlug: 'study',
        description: 'Вымышленное обсуждение для проверки комментариев.', status: 'Опубликована',
      }));
      db.prepare('INSERT INTO idea_comments(idea_id,author_id,body,created_at) VALUES (?,?,?,?)')
        .run('demo-idea-exchange', owner, 'Демо: можно начать с материалов по фронтенду.', timestamp);
      const thread = db.prepare('INSERT INTO direct_chats(user_a,user_b) VALUES (?,?)').run(owner, peer);
      db.prepare('INSERT INTO chat_messages(chat_id,author_id,body,created_at) VALUES (?,?,?,?)')
        .run(thread.lastInsertRowid, peer, 'Привет! Это вымышленный диалог для проверки чатов.', timestamp);
      db.prepare('INSERT INTO community_members(slug,city,account_id) VALUES (?,?,?)')
        .run('study', 'Ставрополь', owner);
      db.prepare('INSERT INTO community_messages(slug,city,author_id,body,created_at) VALUES (?,?,?,?,?)')
        .run('study', 'Ставрополь', owner, 'Демо: это пример сообщения сообщества.', timestamp);
      db.prepare('INSERT INTO campus_demo_seed(id) VALUES (1)').run();
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
