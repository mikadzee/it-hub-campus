import { opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(event => {
  const account = currentAccount(event);
  if (!account) return [];
  return opportunityDb().prepare('SELECT catalog, entry_id AS id, action, status, created_at AS createdAt FROM campus_participation WHERE account_id = ? ORDER BY created_at DESC').all(account.id);
});
