import { changeChatMessage } from '../../../utils/chat-message';

export default defineEventHandler(async event => {
  const input = await readBody(event);
  const { slug, city, account } = requireCommunityChat(event, input?.city);
  return changeChatMessage({ slug, city }, account.id, input);
});
