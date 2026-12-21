import { changeChatMessage } from '../../../utils/chat-message';

export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { id, account, chat } = requireDirectChat(event);
  if (input?.action === 'edit' && chat.peerBlocked) throw createError({ statusCode: 403, statusMessage: 'Recipient unavailable' });
  return changeChatMessage({ chatId: id }, account.id, input);
});
