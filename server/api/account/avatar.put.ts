import { decodeCampusAvatar, storeCampusAvatar } from '../../utils/campus-avatar';

export default defineEventHandler(async event => {
  const account = requireCampusAccount(event);
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > 400_000) {
    throw createError({ statusCode: 413, statusMessage: 'Avatar too large' });
  }
  const input = await readBody(event);
  const image = decodeCampusAvatar(input?.image);
  const db = campusDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const avatar = storeCampusAvatar(db, account.id, image);
    db.exec('COMMIT');
    return { avatar };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
});
