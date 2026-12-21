import { chatMessageQuery } from '../../../utils/chat-message';

export default defineEventHandler(event=>{
  const {slug,city,account,room}=requireCommunityChat(event,getQuery(event).city);
  const before=Number(getQuery(event).before??Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<1)throw createError({statusCode:400,statusMessage:'Invalid cursor'});
  const query = chatMessageQuery({ slug, city });
  const rows = query.list(before, 51);
  return { revision: query.revision(), peer: room.title, peerId: 0, icon: room.icon, accountId: account.id, blocked: false, peerRead: 0, readId: room.readId, messages:rows.slice(0,50).reverse(),hasOlder:rows.length>50};
});
