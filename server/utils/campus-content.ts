import { events, sections } from '#shared/campus';

type ContentKind = 'events' | 'ideas' | 'projects';
type ContentRow = { id: string; kind: ContentKind; owner: number; payload: string; hidden: number; author: string };

export const contentKinds = ['events', 'ideas', 'projects'] as const;

export function contentRows(kind: ContentKind, includeHidden: boolean) {
  return (campusDb().prepare(`
    SELECT content.*, accounts.name as author FROM content JOIN accounts ON accounts.id = content.owner
    WHERE kind = ? AND ((hidden = 0 AND accounts.blocked = 0) OR ? = 1) ORDER BY content.rowid DESC
  `).all(kind, Number(includeHidden)) as ContentRow[]).map(row => ({
    ...JSON.parse(row.payload), id: row.id, owner: row.owner, author: row.author, hidden: Boolean(row.hidden), demo: false,
  }));
}

export function demoContent(kind: ContentKind) {
  const fixtures = kind === 'events' ? events : sections[kind].items;
  return fixtures.map(item => ({ ...item, demo: true }));
}
