import { profileAccess } from '../../../../utils/student-profile';

export default defineEventHandler(event => {
  const viewer = currentAccount(event);
  const { db, id } = profileAccess(viewer, getRouterParam(event, 'id') || '');
  const input = getQuery(event);
  const direction = input.kind === 'following' ? 'following' : 'followers';
  const cursor = Number(input.before ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(cursor) || cursor < 1) throw createError({ statusCode: 400, statusMessage: 'Invalid cursor' });
  const term = typeof input.q === 'string' ? input.q.trim().toLocaleLowerCase('ru').slice(0, 100) : '';
  const column = direction === 'following' ? 'f.follower_id' : 'f.author_id';
  const relation = direction === 'following' ? 'f.author_id' : 'f.follower_id';
  const statement = db.prepare(`
    SELECT a.id, a.name, json_extract(a.profile, '$.avatar') AS avatar,
      EXISTS (SELECT 1 FROM campus_follows v WHERE v.follower_id=:viewer AND v.author_id=a.id) AS following
    FROM campus_follows f JOIN accounts a ON a.id=${relation}
    WHERE ${column}=:id AND a.id < :cursor AND a.blocked=0
      AND (a.id=:viewer OR (a.role='student' AND (a.moderator=1 OR json_extract(a.profile,'$.directoryVisible')=1)))
    ORDER BY a.id DESC
  `);
  const result: { id: number; name: string; avatar?: string; following: boolean }[] = [];
  for (const row of statement.iterate({ id, viewer: viewer?.id ?? 0, cursor })) {
    const name = String(row.name);
    if (!name.toLocaleLowerCase('ru').includes(term)) continue;
    result.push({ id: Number(row.id), name, avatar: String(row.avatar ?? ''), following: Boolean(row.following) });
    if (result.length === 31) break;
  }
  const people = result.slice(0, 30);
  return { people, next: result.length > 30 ? people.at(-1)?.id : undefined };
});
