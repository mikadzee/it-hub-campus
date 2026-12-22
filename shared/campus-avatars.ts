export const campusAvatars = [
  { id: 'spongebob', name: 'Спанч Боб' },
  { id: 'patrick', name: 'Патрик' },
  { id: 'squidward', name: 'Сквидвард' },
] as const;
const legacy = ['manta','octo','jelly','puffer','turtle','seahorse','whale','crab'];
export const isCampusAvatar = (value: unknown) => campusAvatars.some(item => item.id === value) || (typeof value === 'string' && legacy.includes(value));
export const campusAvatarPath = (value: unknown) => campusAvatars.some(item => item.id === value) ? '/images/avatars/bikini/' + value + '.png' : typeof value === 'string' && legacy.includes(value) ? '/images/avatars/' + value + '.svg' : '';
export function profileAvatarPath(value: unknown) {
  return typeof value === 'string' && /^\/api\/campus\/avatars\/[1-9]\d*\?v=[0-9a-f-]{36}$/.test(value) ? value : campusAvatarPath(value);
}
