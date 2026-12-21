import { followsPublications, isFollowPublication, notifyFollowers } from '../../../utils/campus-follows';
import { canModerate, canOrganizeEvents } from '#shared/campus-roles';
import { recordCampusModeration } from '../../../utils/campus-moderation';
import { randomUUID } from 'node:crypto';
import { projectCovers } from '#shared/project-covers';
import { initiativeStatuses } from '#shared/opportunities';
import { notifyOpportunity, opportunityCatalog, opportunityDb } from '../../../utils/opportunity-store';

export default defineEventHandler(async event => {
  const catalog = opportunityCatalog(getRouterParam(event, 'catalog'));
  const account = requireCampusAccount(event, !['events', 'projects', 'initiatives'].includes(catalog));
  const events = catalog === 'events';
  const managesEvents = events && canModerate(account.role);
  if (events && !canOrganizeEvents(account.role)) throw createError({ statusCode: 403, statusMessage: 'Event organizer required' });
  const body = await readBody(event);
  const field = (key: string, limit = 120) => typeof body?.[key] === 'string' ? body[key].trim().slice(0, limit) : '';
  const db = opportunityDb();
  const id = field('id') || randomUUID();
  const existingV4 = field('id') ? db.prepare('SELECT owner,payload,archived FROM campus_opportunities WHERE id = ? AND catalog = ?').get(id, catalog) : undefined;
  const legacyKind = catalog === 'initiatives' ? 'ideas' : catalog;
  const existingLegacy = field('id') && !existingV4 && ['events','projects','ideas'].includes(legacyKind)
    ? db.prepare('SELECT owner,payload,hidden AS archived FROM content WHERE id = ? AND kind = ?').get(id, legacyKind)
    : undefined;
  const existing = existingV4 ?? existingLegacy;
  if (field('id') && !existing) throw createError({ statusCode: 404, statusMessage: 'Entry not found' });
  if (existing && existing.owner !== account.id && account.role !== 'admin' && !managesEvents) throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  const previous = existing ? JSON.parse(String(existing.payload)) : {};
  const startsAt = field('startsAt');
  const deadline = field('deadline');
  if ([startsAt, deadline].some(value => value && !Number.isFinite(Date.parse(value)))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid date' });
  }
  const link = (key: string) => {
    const value = field(key, 500);
    if (!value) return '';
    try { if (new URL(value).protocol === 'https:') return value; } catch {}
    throw createError({ statusCode: 400, statusMessage: 'HTTPS link required' });
  };
  const draftStatus = field('status', 60);
  const status = catalog === 'initiatives'
    ? (account.role === 'admin' && initiativeStatuses.includes(draftStatus) ? draftStatus : previous.status || 'На модерации')
    : draftStatus;
  let photo = (account.role === 'admin' || events) && typeof body?.photo === 'string' && body.photo !== previous.photo && !projectCovers.some(cover => cover.path === body.photo) ? link('photo') : previous.photo;
  if (catalog === 'projects' && Object.hasOwn(body ?? {}, 'projectCover')) {
    const cover = projectCovers.find(item => item.id === body.projectCover);
    if (!cover && body.projectCover !== '') throw createError({statusCode:400,statusMessage:'Invalid project cover'});
    photo = cover?.path || '';
  }
  const payload = {
    ...previous,
    title: field('title'), description: field('description', 4000), category: field('category', 80),
    city: (account.role === 'admin' || managesEvents) ? field('city') : previous.city || account.city,
    tags: field('tags', 300).split(',').map((tag: string) => tag.trim()).filter(Boolean).slice(0, 12),
    startsAt, deadline, place: field('place'), organizer: field('organizer'),
    format: field('format', 60), openRole: field('openRole'), status,
    capacity: Math.min(10000, Math.max(0, Math.trunc(Number(body?.capacity) || 0))),
    response: account.role === 'admin' ? field('response', 3000) : previous.response,
    ...(catalog === 'events' ? { audience: field('audience', 1000), agenda: field('agenda', 2000), speakers: field('speakers', 900) } : {}),
    ...(['events', 'career', 'clubs', 'projects'].includes(catalog) ? { requirements: field('requirements', 1600) } : {}),
    ...(catalog === 'career' ? { responsibilities: field('responsibilities', 1800), conditions: field('conditions', 1800) } : {}),
    ...(catalog === 'projects' ? { problem: field('problem', 1600), goals: field('goals', 1600), github: link('github'), figma: link('figma') } : {}),
    createdAt: previous.createdAt || new Date().toISOString(),
    externalUrl: link('externalUrl'), photo,
  };
  if (!payload.title || !payload.description || !payload.category || (catalog === 'events' && (!startsAt || !payload.place))) {
    throw createError({ statusCode: 400, statusMessage: 'Required fields missing' });
  }
  try {
    db.exec('BEGIN IMMEDIATE');
    const archived = account.role === 'admin' && typeof body?.archived === 'boolean' ? Number(body.archived) : Number(existing?.archived ?? 0);
    if (existingLegacy) db.prepare('UPDATE content SET payload = ?, hidden = ? WHERE id = ? AND kind = ?').run(JSON.stringify(payload), archived, id, legacyKind);
    else if (existingV4) db.prepare('UPDATE campus_opportunities SET payload = ?, archived = ? WHERE id = ?').run(JSON.stringify(payload), archived, id);
    else db.prepare('INSERT INTO campus_opportunities VALUES (?,?,?,?,?)').run(id, catalog, account.id, JSON.stringify(payload), archived);
    if (!archived && followsPublications(catalog) && isFollowPublication(catalog, status) &&
        (!existing || !isFollowPublication(catalog, previous.status))) {
      notifyFollowers(Number(existing?.owner ?? account.id), catalog, id, payload.title);
    }
    if (catalog === 'initiatives' && previous.status !== status) {
      db.prepare('INSERT INTO campus_initiative_history (entry_id,status,created_at) VALUES (?,?,?)').run(id, status, new Date().toISOString());
    }
    if (existing && catalog === 'initiatives' && account.role === 'admin' && (status !== previous.status || payload.response !== previous.response)) {
      notifyOpportunity(Number(existing.owner), 'Обновление инициативы «' + payload.title + '»', catalog, id);
    }
    if (events) recordCampusModeration(account.id, existing ? 'event_edit' : 'event_create', 'event', id, payload.title);
    if (existing && catalog === 'events' && (previous.startsAt !== startsAt || previous.status !== status || archived !== existing.archived)) {
      const registrations = db.prepare("SELECT account_id FROM campus_participation WHERE catalog = 'events' AND entry_id = ? AND action = 'register' AND status = 'active'").all(id);
      for (const row of registrations) notifyOpportunity(Number(row.account_id), 'Обновление мероприятия «' + payload.title + '»', catalog, id);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { id };
});
