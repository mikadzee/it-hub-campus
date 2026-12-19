import { isCampusAvatar } from '#shared/campus-avatars';
export default defineEventHandler(async event => {
  if (Number(getRequestHeader(event,'content-length')||0)>2_810_000) throw createError({statusCode:413,statusMessage: 'Photo too large'});
  const input = await readBody(event);
  const { db, id, account, chat } = requireDirectChat(event);
  requireCampusWriting(account.id);
  if (chat.peerBlocked) throw createError({ statusCode: 403, statusMessage: 'Recipient unavailable' });
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  const kind = input?.kind ?? 'text';
  if (!['text','photo','sticker'].includes(kind) || body.length > 2000 || (kind==='text'&&!body) || (kind==='sticker'&&!isCampusAvatar(body))) throw createError({ statusCode: 400, statusMessage: 'Invalid message' });
  const requestId = input?.requestId;
  if (requestId !== undefined && (typeof requestId !== 'string' || !/^[a-zA-Z0-9-]{8,80}$/.test(requestId))) throw createError({statusCode:400,statusMessage:'Invalid request ID'});
  if (requestId) {
    const existing = db.prepare('SELECT id,body,kind,author_id AS authorId,created_at AS createdAt FROM chat_messages WHERE chat_id=? AND author_id=? AND request_id=?').get(id,account.id,requestId);
    if (existing) return existing;
  }
  const recent = db.prepare('SELECT count(*) AS total FROM chat_messages WHERE author_id = ? AND created_at >= ?')
    .get(account.id, new Date(Date.now() - 60_000).toISOString());
  if (Number(recent?.total) >= 30) throw createError({ statusCode: 429, statusMessage: 'Too many messages' });
  const createdAt = new Date().toISOString();
  let image: Buffer | undefined;
  if (kind === 'photo') {
    if (typeof input.image !== 'string' || input.image.length > 2_800_000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.image)) throw createError({statusCode:400,statusMessage:'Invalid JPEG'});
    image = Buffer.from(input.image.split(',')[1]!, 'base64');
    const dimensions = jpegDimensions(image);
    if (!dimensions || dimensions.width < 1 || dimensions.height < 1 || dimensions.width > 1800 || dimensions.height > 1800 || image.length > 2_000_000 || image.at(-2)!==255 || image.at(-1)!==217) throw createError({statusCode:400,statusMessage:'Invalid photo'});
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    const inserted = db.prepare('INSERT INTO chat_messages (chat_id, author_id, body, created_at, request_id, kind) VALUES (?, ?, ?, ?, ?, ?)').run(id, account.id, body, createdAt, requestId ?? null, kind);
    const messageId = Number(inserted.lastInsertRowid);
    if (image) db.prepare('INSERT INTO chat_photos VALUES (?,?)').run(messageId,image);
    db.exec('COMMIT');
    return { id: messageId, body, kind, authorId: account.id, createdAt };
  } catch (error) { db.exec('ROLLBACK'); throw error; }
});
