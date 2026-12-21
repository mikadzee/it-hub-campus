export default defineEventHandler(event => {
  const { db,id }=requireDirectChat(event);
  const messageId=Number(getRouterParam(event,'messageId'));
  const row=Number.isSafeInteger(messageId)&&db.prepare('SELECT p.image FROM chat_photos p JOIN chat_messages m ON m.id=p.message_id WHERE m.chat_id=? AND m.id=? AND m.deleted=0').get(id,messageId);
  if (!row) throw createError({statusCode:404,statusMessage:'Photo not found'});
  setResponseHeaders(event,{'content-type':'image/jpeg','cache-control':'private, no-store','x-content-type-options':'nosniff'});
  return Buffer.from(row.image as Uint8Array);
});
