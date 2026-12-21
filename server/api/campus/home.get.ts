import { opportunities, opportunityDb } from '../../utils/opportunity-store';
import { rankCampusProjects } from '../../utils/campus-ranking';
import { campusFriends } from '../../utils/campus-people';
import { campusCommunities, communityTopics } from '../../utils/campus-communities';
import type { CampusCatalog, CampusHome, CampusParticipation } from '#shared/opportunities';
export default defineEventHandler(event => {
  const account = currentAccount(event);
  const query = getQuery(event).city;
  const city = typeof query === 'string' ? query : account?.city || '';
  const local = (catalog: CampusCatalog) => opportunities(catalog).filter(item => !item.demo && (!city || !item.city || item.city === city));
  const events = local('events').filter(item => !item.past && item.status !== 'Отменено').sort((a,b)=>(a.startsAt||'9999').localeCompare(b.startsAt||'9999'));
  const ranking = rankCampusProjects(city);
  const ideas = communityTopics(city);
  const db = opportunityDb();
  const comments = db.prepare(`SELECT count(*) AS total,
    (SELECT c2.body FROM idea_comments c2 JOIN accounts a2 ON a2.id=c2.author_id WHERE c2.idea_id=:id AND c2.deleted=0 AND a2.blocked=0 ORDER BY c2.id DESC LIMIT 1) AS latest,
    max(c.created_at) AS latestAt FROM idea_comments c JOIN accounts a ON a.id=c.author_id WHERE c.idea_id=:id AND c.deleted=0 AND a.blocked=0`);
  const discussions = ideas.map(item => {
    const row=comments.get({id:item.id});
    return {...item,comments:Number(row?.total||0),latest:account && row?.latest ? String(row.latest) : undefined,latestAt:row?.latestAt ? String(row.latestAt) : undefined};
  }).sort((a,b)=>b.comments-a.comments||(b.latestAt||'').localeCompare(a.latestAt||'')).slice(0,4);
  const news = [
    ...ranking.map(({project:item})=>({catalog:'projects' as const,item})),
    ...ideas.map(item=>({catalog:'initiatives' as const,item})),
    ...local('announcements').filter(item=>!item.city||item.city===account?.city).map(item=>({catalog:'announcements' as const,item})),
  ].filter(entry=>entry.item.createdAt).sort((a,b)=>(b.item.createdAt||'').localeCompare(a.item.createdAt||'')).slice(0,4);
  const activity = account ? db.prepare('SELECT catalog, entry_id AS id, action, status, created_at AS createdAt FROM campus_participation WHERE account_id=?').all(account.id).map(row => ({catalog:row.catalog as CampusParticipation['catalog'],id:String(row.id),action:row.action as CampusParticipation['action'],status:String(row.status),createdAt:String(row.createdAt)})) : [];
  const teams = ranking.map(entry=>entry.project).filter(item=>item.openRole);
  const profile = account ? JSON.parse(account.profile) : {};
  const preferences = String((profile.skills||'')+','+(profile.interests||'')).split(',').map(value=>value.trim().toLowerCase()).filter(Boolean);
  const communities = campusCommunities(city,account?.id||0,ideas).map(community=>{
    const tokens = [community.title,community.summary,...community.topics.flatMap(item=>[item.title,...item.tags])].join(' ').toLowerCase();
    return {community,score:preferences.filter(tag=>tokens.includes(tag)).length+(community.joined?1:0)};
  }).sort((a,b)=>b.score-a.score).map(item=>item.community);
  const result: CampusHome = {totals:{events:events.length,teams:teams.length},events:events.slice(0,10), ranking:ranking.slice(0,3),
    people:campusFriends(account,city),teams:teams.slice(0,3),
    discussions,communities,news,
    activity,
  };
  return result;
});
