import { contentKinds, contentRows, demoContent } from '../../utils/campus-content';

export default defineEventHandler(event => {
  const kind = contentKinds.find(value => value === getRouterParam(event, 'kind'));
  if (!kind) throw createError({ statusCode: 404, statusMessage: 'Catalog not found' });
  const account = currentAccount(event);
  const adminView = getQuery(event).manage === '1' && account?.role === 'admin';
  return [...contentRows(kind, adminView), ...(adminView ? [] : demoContent(kind))];
});
