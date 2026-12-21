import { opportunities } from '../../../utils/opportunity-store';

export default defineEventHandler(event => {
  requireCampusModerator(event);
  return opportunities('initiatives').filter(item => !item.demo && item.status === 'На модерации');
});
