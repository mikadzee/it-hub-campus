import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export function decodeCampusAvatar(input: unknown) {
  if (typeof input !== 'string' || input.length > 400_000 ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid JPEG' });
  }
  const image = Buffer.from(input.split(',')[1]!, 'base64');
  const dimensions = jpegDimensions(image);
  if (image.length > 290_000 || !dimensions || dimensions.width !== 384 || dimensions.height !== 384 ||
      image.at(-2) !== 255 || image.at(-1) !== 217) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid avatar size' });
  }
  return image;
}

// The caller owns the transaction, allowing account creation and photo storage
// to complete as a single operation as well as an ordinary profile update.
export function storeCampusAvatar(db: DatabaseSync, accountId: number, image: Buffer) {
  const avatar = '/api/campus/avatars/' + accountId + '?v=' + randomUUID();
  db.prepare(`INSERT INTO campus_profile_avatars (account_id, image) VALUES (?, ?)
    ON CONFLICT(account_id) DO UPDATE SET image = excluded.image`).run(accountId, image);
  db.prepare("UPDATE accounts SET profile = json_set(profile, '$.avatar', ?) WHERE id = ?").run(avatar, accountId);
  return avatar;
}
