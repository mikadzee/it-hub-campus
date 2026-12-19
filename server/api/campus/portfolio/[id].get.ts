import { opportunities, opportunityDb } from '../../../utils/opportunity-store';

export default defineEventHandler(event => {
  const id = Number(getRouterParam(event, 'id'));
  if (!Number.isSafeInteger(id) || id < 1) throw createError({ statusCode: 404, statusMessage: 'Portfolio not found' });
  const db = opportunityDb();
  const account = db.prepare("SELECT name,city,profile FROM accounts WHERE id = ? AND role = 'student' AND blocked = 0").get(id);
  const preference = account ? JSON.parse(String(account.profile)) : null;
  if (!account || preference?.portfolioVisible !== true) throw createError({ statusCode: 404, statusMessage: 'Portfolio not found' });
  const grants = db.prepare("SELECT entry_id FROM campus_participation WHERE account_id = ? AND catalog = 'achievements' AND action = 'award' AND status = 'accepted'").all(id);
  return {
    name: account.name, city: account.city, specialization: preference.specialization, about: preference.about, skills: preference.skills,
    link: typeof preference.link === 'string' && preference.link.startsWith('https://') ? preference.link : '',
    projects: opportunities('projects').filter(item => item.owner === id).map(({ id, title }) => ({ id, title })),
    achievements: opportunities('achievements').filter(item => grants.some(grant => grant.entry_id === item.id)).map(({ id, title }) => ({ id, title })),
  };
});
