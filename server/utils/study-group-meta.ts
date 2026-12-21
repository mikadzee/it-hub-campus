import { campusDb } from './campus-db';

export function studyGroupMetaDb() {
  const db = campusDb();
  db.exec(`CREATE TABLE IF NOT EXISTS campus_group_metadata (
    city TEXT NOT NULL, college TEXT NOT NULL, name TEXT NOT NULL, direction TEXT NOT NULL,
    course TEXT NOT NULL CHECK(course IN ('1','2','3','4','5')), PRIMARY KEY(city,college,name),
    FOREIGN KEY(city,college,name) REFERENCES study_groups(city,college,name)
  )`);
  if (import.meta.dev && process.env.ITHUB_DEMO === '1') {
    db.prepare(`INSERT OR IGNORE INTO campus_group_metadata
      SELECT city,college,name,CASE name WHEN 'Группа 5' THEN 'Дизайн' ELSE 'Разработка' END,
      CASE name WHEN 'Группа 5' THEN '2' ELSE '1' END FROM study_groups`).run();
  }
  return db;
}
