import type { CampusRole } from '#shared/campus-roles';

export interface CampusAccount {
  id: number;
  name: string;
  email: string;
  role: CampusRole;
  city: string;
  college: string;
  group: string;
  directoryVisible?: boolean;
  [key: string]: string | number | boolean | undefined;
}

export function useCampusAccount() {
  const request = useRequestFetch();
  return useAsyncData('campus-account', () => request<CampusAccount | null>('/api/account/me')
    .then(account => ({ account })));
}
