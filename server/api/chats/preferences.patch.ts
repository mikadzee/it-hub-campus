import { maxPinnedChats } from '#shared/chat-conversations';

export default defineEventHandler(async event => {
  const input = await readBody(event);
  const account = requireCampusAccount(event);
  const { pinned, muted } = input ?? {};
  if ((pinned === undefined && muted === undefined) || (pinned !== undefined && typeof pinned !== 'boolean')
    || (muted !== undefined && typeof muted !== 'boolean')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid conversation preferences' });
  }
  const db = campusDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    let save;
    let previous;
    if (input.kind === 'direct' && Number.isSafeInteger(input.id)) {
      const row = db.prepare(`
        SELECT p.pinned_at AS pinnedAt, coalesce(p.muted,0) AS muted
        FROM direct_chats c LEFT JOIN direct_chat_preferences p ON p.chat_id=c.id AND p.account_id=:account
        WHERE c.id=:chat AND :account IN (c.user_a,c.user_b)
      `).get({ chat: input.id, account: account.id });
      if (!row) throw createError({ statusCode: 404, statusMessage: 'Chat not found' });
      previous = row;
      save = (pin: string | null, mute: boolean) => db.prepare(`
        INSERT INTO direct_chat_preferences(chat_id,account_id,pinned_at,muted) VALUES (?,?,?,?)
        ON CONFLICT(chat_id,account_id) DO UPDATE SET pinned_at=excluded.pinned_at, muted=excluded.muted
      `).run(input.id, account.id, pin, Number(mute));
    } else if (input.kind === 'community' && typeof input.slug === 'string') {
      const { slug, city } = requireCommunityChat(event, input.city, input.slug);
      previous = db.prepare('SELECT pinned_at AS pinnedAt, notifications=0 AS muted FROM community_members WHERE slug=? AND city=? AND account_id=?')
        .get(slug, city, account.id)!;
      save = (pin: string | null, mute: boolean) => db.prepare('UPDATE community_members SET pinned_at=?, notifications=? WHERE slug=? AND city=? AND account_id=?')
        .run(pin, Number(!mute), slug, city, account.id);
    } else {
      throw createError({ statusCode: 400, statusMessage: 'Invalid conversation' });
    }
    const previousPin = typeof previous.pinnedAt === 'string' ? previous.pinnedAt : null;
    if (pinned === true && !previousPin) {
      const pins = db.prepare(`
        SELECT (SELECT count(*) FROM direct_chat_preferences WHERE account_id=:id AND pinned_at IS NOT NULL)
          + (SELECT count(*) FROM community_members WHERE account_id=:id AND pinned_at IS NOT NULL) AS total
      `).get({ id: account.id });
      if (Number(pins?.total) >= maxPinnedChats) throw createError({ statusCode: 409, statusMessage: 'Pinned chat limit reached' });
    }
    const pinnedAt = pinned === false ? null : previousPin ?? (pinned ? new Date().toISOString() : null);
    const isMuted = muted ?? Boolean(previous.muted);
    save(pinnedAt, isMuted);
    db.exec('COMMIT');
    return { pinnedAt, muted: isMuted };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
