import type { H3Event } from 'h3';
import { sections } from '#shared/campus';

export function requireIdeaDiscussion(event: H3Event) {
  const account = requireCampusAccount(event);
  const id = getRouterParam(event, 'id');
  const db = campusDb();
  const actual = id && db.prepare("SELECT id FROM content WHERE id = ? AND kind = 'ideas' AND hidden = 0").get(id);
  if (!id || (!actual && !sections.ideas.items.some(idea => idea.id === id))) {
    throw createError({ statusCode: 404, statusMessage: 'Idea not found' });
  }
  return { db, id, account };
}
