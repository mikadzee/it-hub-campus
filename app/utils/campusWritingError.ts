export function campusWritingError(error: unknown) {
  const response = (error as { data?: { message?: string; data?: { code?: string } } } | undefined)?.data;
  return response?.data?.code === 'writing_restricted' ? response.message : undefined;
}
