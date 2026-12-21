import { randomUUID } from 'node:crypto';
import { contentKinds } from '../../utils/campus-content';

export default defineEventHandler(async event => {
  const kind = contentKinds.find(value => value === getRouterParam(event, 'kind'));
  if (!kind) throw createError({ statusCode: 404, statusMessage: 'Catalog not found' });
  const account = requireCampusAccount(event, kind === 'events');
  const body = await readBody(event);
  const field = (name: string, limit: number) => typeof body?.[name] === 'string' ? body[name].trim().slice(0, limit) : '';
  const title = field('title', 120);
  const description = field('description', 3000);
  let category = field('category', 60);
  if (kind === 'projects' && !category) category = 'Студенческий проект';
  const db = campusDb();
  const id = typeof body?.id === 'string' ? body.id : randomUUID();
  const current = body?.id ? db.prepare('SELECT owner, hidden, payload FROM content WHERE id = ? AND kind = ?').get(id, kind) : undefined;
  if (body?.id && !current) throw createError({ statusCode: 404, statusMessage: 'Entry not found' });
  if (current && current.owner !== account.id && account.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  const categorySlug = kind === 'ideas' ? field('categorySlug', 40) : '';
  if (categorySlug) {
    const topic = db.prepare('SELECT title, enabled FROM discussion_categories WHERE slug = ?').get(categorySlug);
    const previousSlug = current && JSON.parse(String(current.payload)).categorySlug;
    if (!topic || (!topic.enabled && previousSlug !== categorySlug)) {
      throw createError({ statusCode: 400, statusMessage: 'Discussion category unavailable' });
    }
    category = String(topic.title);
  }
  if (!title || !description || !category || (kind === 'ideas' && !current && !categorySlug)) {
    throw createError({ statusCode: 400, statusMessage: 'Required fields missing' });
  }
  const tags = field('tags', 200).split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 10);
  const payload = {
    title, description, category, tags,
    city: normalizeCommunityCity(field('city', 100) || (current ? JSON.parse(String(current.payload)).city || '' : account.city)),
    ...(categorySlug ? { categorySlug } : {}),
    ...(kind === 'projects' ? { openRole: field('openRole', 100) } : {}),
    createdAt: current ? JSON.parse(String(current.payload)).createdAt : new Date().toISOString(),
    ...(kind === 'events' ? {
      date: field('date', 80), time: field('time', 80), place: field('place', 140),
      organizer: field('organizer', 140), past: Boolean(body.past), mark: '✳',
    } : {}),
  };
  if (kind === 'events' && (!payload.date || !payload.place || !payload.time || !payload.organizer)) {
    throw createError({ statusCode: 400, statusMessage: 'Event details missing' });
  }
  const hidden = account.role === 'admin' && typeof body.hidden === 'boolean' ? Number(body.hidden) : Number(current?.hidden ?? 0);
  if (current) db.prepare('UPDATE content SET payload = ?, hidden = ? WHERE id = ?').run(JSON.stringify(payload), hidden, id);
  else db.prepare('INSERT INTO content (id, kind, owner, payload, hidden) VALUES (?, ?, ?, ?, ?)').run(id, kind, account.id, JSON.stringify(payload), hidden);
  return { id };
});
