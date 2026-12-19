import { rankCampusProjects } from '../../../utils/campus-ranking';
export default defineEventHandler(event => {
  const city = getQuery(event).city;
  return rankCampusProjects(typeof city === 'string' ? city : '');
});
