import { type CampusAction, type CampusCatalog, type CampusNotification, type CampusOpportunity, type CampusParticipation } from '#shared/opportunities';

export const useCatalog = (catalog: CampusCatalog) =>
  useFetch<CampusOpportunity[]>('/api/campus/catalog/' + catalog, { default: () => [] });

export const useCampusAlerts = () =>
  useFetch<CampusNotification[]>('/api/campus/notifications', { key: 'campus-alerts', default: () => [] });

export const useCampusActivity = () =>
  useFetch<CampusParticipation[]>('/api/campus/actions', { key: 'campus-activity', default: () => [] });

export function useCampusAction() {
  const account = useNuxtData<{ account: CampusAccount | null }>('campus-account');
  const route = useRoute();
  const busy = ref(false);
  const message = ref('');
  async function change(catalog: CampusCatalog, id: string, action: CampusAction, active: boolean) {
    if (!account.data.value?.account) {
      await navigateTo({ path: '/auth', query: { next: route.fullPath } });
      return false;
    }
    if (busy.value) return false;
    busy.value = true;
    message.value = '';
    try {
      await $fetch('/api/campus/actions', { method: 'PUT', body: { catalog, id, action, active } });
      await refreshNuxtData(['campus-activity', 'campus-alerts']);
      return true;
    } catch (error) {
      message.value = (error as { data?: { message?: string } }).data?.message || 'Не удалось сохранить изменение. Попробуй ещё раз.';
      return false;
    } finally { busy.value = false; }
  }
  return { busy, message, change };
}

export function campusDate(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Moscow' }).format(new Date(value));
}

export function useProjectRanking(city = useState<string>('selected-campus', () => '')) {
  return useFetch<import('#shared/opportunities').RankedProject[]>('/api/campus/projects/ranking', {
    query: { city }, key: 'project-ranking', default: () => [],
  });
}
export function useFriends() {
  const city = useState<string>('selected-campus', () => '');
  return useFetch<import('#shared/opportunities').CampusFriend[]>('/api/campus/friends', {
    query: { city }, key: 'campus-friends', default: () => [],
  });
}
