export type CampusRole = 'student' | 'organizer' | 'moderator' | 'admin';

export function canModerate(role: CampusRole | undefined) {
  return role === 'admin' || role === 'moderator';
}

export function canOrganizeEvents(role: CampusRole | undefined) {
  return role === 'organizer' || canModerate(role);
}

export const campusRoleLabels = {
  student: 'Студент',
  organizer: 'Организатор',
  moderator: 'Модератор',
  admin: 'Администратор',
} satisfies Record<CampusRole, string>;
