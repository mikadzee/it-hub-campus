import { followingFeed } from '../../utils/campus-follows';

export default defineEventHandler(event => {
  const account = requireCampusAccount(event);
  return followingFeed(account.id);
});
