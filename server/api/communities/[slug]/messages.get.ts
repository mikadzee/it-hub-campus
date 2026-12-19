export default defineEventHandler(event=>{
  const {db,slug,city,account,room}=requireCommunityChat(event,getQuery(event).city);
  const before=Number(getQuery(event).before??Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<1)throw createError({statusCode:400,statusMessage:'Invalid cursor'});
  const rows=db.prepare(`SELECT m.id,m.body,m.author_id AS authorId,m.created_at AS createdAt,a.name AS author,a.moderator AS moderator,json_extract(a.profile,'$.avatar') AS avatar FROM community_messages m JOIN accounts a ON a.id=m.author_id WHERE m.slug=? AND m.city=? AND m.id<? AND a.blocked=0 ORDER BY m.id DESC LIMIT 51`).all(slug,city,before);
  return { peer: room.title, peerId: 0, icon: room.icon, accountId: account.id, blocked: false, peerRead: 0, readId: room.readId, messages:rows.slice(0,50).reverse(),hasOlder:rows.length>50};
});
