export const campusAvatars = [
  { id: 'manta', name: 'Манти' },
  { id: 'octo', name: 'Окти' },
  { id: 'jelly', name: 'Блик' },
  { id: 'puffer', name: 'Пуф' },
  { id: 'turtle', name: 'Тори' },
  { id: 'seahorse', name: 'Сёма' },
  { id: 'whale', name: 'Волна' },
  { id: 'crab', name: 'Крабби' },
] as const;
export const isCampusAvatar = (value: unknown) => campusAvatars.some(item => item.id === value);
export const campusAvatarPath = (value: unknown) => isCampusAvatar(value) ? '/images/avatars/' + value + '.svg' : '';

export function profileAvatarPath(value: unknown) {
  return typeof value === 'string' && /^\/api\/campus\/avatars\/[1-9]\d*\?v=[0-9a-f-]{36}$/.test(value)
    ? value : campusAvatarPath(value);
}
