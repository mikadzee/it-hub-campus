import type { H3Event } from 'h3';
export function requireCommunityChat(event:H3Event, cityInput:unknown, slug = getRouterParam(event,'slug')||'') {
  const account=requireCampusAccount(event), db=campusDb();
  const city=normalizeCommunityCity(cityInput);
  const allowed=db.prepare('SELECT c.title, c.icon, m.read_id AS readId FROM community_members m JOIN discussion_categories c ON c.slug=m.slug WHERE m.slug=? AND m.city=? AND m.account_id=? AND c.enabled=1').get(slug,city,account.id);
  if(!allowed)throw createError({statusCode:403,statusMessage:'Community membership required'});
  return {account,db,slug,city,room:allowed};
}
