import { randomUUID } from 'node:crypto';

export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > 400_000) {
    throw createError({ statusCode: 413, statusMessage: 'Avatar too large' });
  }
  const input = await readBody(event);
  if (typeof input?.image !== 'string' || input.image.length > 400_000 ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.image)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid JPEG' });
  }
  const image = Buffer.from(input.image.split(',')[1]!, 'base64');
  const dimensions = jpegDimensions(image);
  if (image.length > 290_000 || !dimensions || dimensions.width !== 384 || dimensions.height !== 384 ||
      image.at(-2) !== 255 || image.at(-1) !== 217) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid avatar size' });
  }

  const db = campusDb();
  const avatar = '/api/campus/avatars/' + account.id + '?v=' + randomUUID();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`INSERT INTO campus_profile_avatars (account_id, image) VALUES (?, ?)
      ON CONFLICT(account_id) DO UPDATE SET image = excluded.image`).run(account.id, image);
    db.prepare("UPDATE accounts SET profile = json_set(profile, '$.avatar', ?) WHERE id = ?").run(avatar, account.id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { avatar };
});
