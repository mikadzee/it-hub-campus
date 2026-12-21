export default defineEventHandler(async event => {
  const actor = requireCampusModerator(event);
  const input = await readBody(event);
  const field = (name: string) => typeof input?.[name] === 'string' ? input[name].trim() : '';
  const slug = field('slug');
  const title = field('title');
  const summary = field('summary');
  const rules = field('rules');
  const accent = field('accent');
  const icon = field('icon');
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug) || !title || title.length > 60 || summary.length > 160 ||
      rules.length > 500 || !['sage', 'lilac', 'peach'].includes(accent) ||
      !['icon-users', 'icon-folder', 'icon-idea', 'icon-calendar'].includes(icon) ||
      !Number.isInteger(input.position) || input.position < 0 || input.position > 10000 || typeof input.enabled !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid category' });
  }
  const db = campusDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db.prepare('SELECT enabled FROM discussion_categories WHERE slug=?').get(slug);
    if (input.create === true && existing) throw createError({ statusCode: 409, statusMessage: 'Community already exists' });
    db.prepare(`
    INSERT INTO discussion_categories VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET title = excluded.title, summary = excluded.summary,
      icon = excluded.icon, accent = excluded.accent, position = excluded.position,
      enabled = excluded.enabled, rules = excluded.rules
  `).run(slug, title, summary, icon, accent, input.position, Number(input.enabled), rules);
    const action = !existing ? 'community_create' : Number(input.enabled) === existing.enabled
      ? 'community_edit' : input.enabled ? 'community_enable' : 'community_disable';
    if (!input.enabled) db.prepare('UPDATE community_members SET pinned_at=NULL WHERE slug=?').run(slug);
    recordCampusModeration(actor.id, action, 'community', slug, title);
    db.exec('COMMIT');
    return { ok: true };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
