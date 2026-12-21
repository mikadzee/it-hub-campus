import type { H3Event } from 'h3';
import { canModerate } from '#shared/campus-roles';
import { opportunities } from './opportunity-store';

export function requireIdeaDiscussion(event: H3Event) {
  const account = requireCampusAccount(event);
  const id = getRouterParam(event, 'id');
  const db = campusDb();
  const actual = id && opportunities('initiatives').find(item => item.id === id && !item.demo);
  const moderator = canModerate(account.role);
  const privateIdea = actual && ['На модерации', 'Отклонена'].includes(actual.status ?? '');
  if (!id || !actual || (privateIdea && actual.owner !== account.id && !moderator)) {
    throw createError({ statusCode: 404, statusMessage: 'Idea not found' });
  }
  return { db, id, account, actual, moderator };
}
