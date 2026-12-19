import { studyGroupMetaDb } from '../../utils/study-group-meta';
export default defineEventHandler(() => studyGroupMetaDb().prepare(`
  SELECT g.city, g.college, g.name, m.direction, m.course FROM study_groups g
  LEFT JOIN campus_group_metadata m USING(city,college,name) ORDER BY g.city,g.college,g.name
`).all());
