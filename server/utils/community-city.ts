export function normalizeCommunityCity(value: unknown) {
  if (value === undefined || value === '') return '';
  if (typeof value !== 'string' || value.length > 100 || !Object.hasOwn(campusLocations(), value)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid city' });
  }
  return value;
}
