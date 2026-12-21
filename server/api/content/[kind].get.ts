import { contentKinds, contentRows, demoContent } from '../../utils/campus-content';

export default defineEventHandler(event => {
  const kind = contentKinds.find(value => value === getRouterParam(event, 'kind'));
  if (!kind) throw createError({ statusCode: 404, statusMessage: 'Catalog not found' });
  const account = currentAccount(event);
  const adminView = getQuery(event).manage === '1' && account?.role === 'admin';
  const { id } = getQuery(event);
  const entries = [...contentRows(kind, adminView), ...(adminView ? [] : demoContent(kind))]
    .filter(entry => typeof id !== 'string' || entry.id === id);
  if (kind !== 'ideas') return entries;

  const replies = campusDb().prepare(
    'SELECT idea_id, count(*) AS replies FROM idea_comments WHERE deleted = 0 GROUP BY idea_id',
  ).all() as { idea_id: string; replies: number }[];
  const byIdea = new Map(replies.map(row => [row.idea_id, row.replies]));
  return entries.map(entry => ({ ...entry, replies: byIdea.get(entry.id) ?? 0 }));
});
