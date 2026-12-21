import { opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  const { id } = await readBody(event) ?? {};
  if (id !== 'all' && (!Number.isInteger(id) || id < 1)) throw createError({ statusCode: 400, statusMessage: 'Invalid notification' });
  opportunityDb().prepare('UPDATE campus_notifications SET read_at = ? WHERE account_id = ? AND read_at IS NULL AND (id = ? OR ? = 1)')
    .run(new Date().toISOString(), account.id, id === 'all' ? 0 : id, Number(id === 'all'));
  return { read: true };
});
