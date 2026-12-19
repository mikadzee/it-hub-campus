import { campusCommunities } from '../../utils/campus-communities';
export default defineEventHandler(event => campusCommunities(normalizeCommunityCity(getQuery(event).city), currentAccount(event)?.id ?? 0));
