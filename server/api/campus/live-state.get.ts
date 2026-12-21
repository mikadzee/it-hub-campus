import { campusLiveState } from '../../utils/campus-live-state';
export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store');
  return campusLiveState(requireCampusAccount(event).id);
});
