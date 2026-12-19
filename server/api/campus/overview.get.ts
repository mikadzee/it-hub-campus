import { opportunities, opportunityDb } from '../../utils/opportunity-store';
export default defineEventHandler(event => {
  requireCampusAccount(event, true);
  const db = opportunityDb();
  return {
    students: Number(db.prepare("SELECT count(*) AS total FROM accounts WHERE role = 'student' AND blocked = 0").get()?.total),
    events: opportunities('events', true).filter(item => !item.past && !item.hidden && item.status !== 'Отменено').length,
    registrations: Number(db.prepare("SELECT count(*) AS total FROM campus_participation WHERE action = 'register' AND status = 'active'").get()?.total),
    initiatives: opportunities('initiatives', true).filter(item => !item.hidden && ['На модерации','На рассмотрении'].includes(item.status ?? '')).length,
    applications: Number(db.prepare("SELECT count(*) AS total FROM campus_participation WHERE status = 'pending'").get()?.total),
    campuses: db.prepare("SELECT city, count(*) AS total FROM accounts WHERE role = 'student' AND blocked = 0 AND city <> '' GROUP BY city ORDER BY total DESC").all(),
  };
});
