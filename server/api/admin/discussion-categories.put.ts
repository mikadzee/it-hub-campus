export default defineEventHandler(async event => {
  requireCampusAccount(event, true);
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
  campusDb().prepare(`
    INSERT INTO discussion_categories VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET title = excluded.title, summary = excluded.summary,
      icon = excluded.icon, accent = excluded.accent, position = excluded.position,
      enabled = excluded.enabled, rules = excluded.rules
  `).run(slug, title, summary, icon, accent, input.position, Number(input.enabled), rules);
  return { ok: true };
});
