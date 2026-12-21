import { friendDb } from './campus-friends';
import { opportunities } from './opportunity-store';
import { defaultCover, isProfileCover } from '#shared/profile-covers';
import type { StudentProfile } from '#shared/student-profile';
import type { CampusParticipation } from '#shared/opportunities';

export function profileDb() {
 const db=friendDb();
 db.exec(`CREATE TABLE IF NOT EXISTS campus_profile_covers (
  account_id INTEGER PRIMARY KEY REFERENCES accounts(id), image BLOB NOT NULL, updated_at TEXT NOT NULL
 )`);
 return db;
}

export function profileAccess(viewer: ReturnType<typeof currentAccount>, raw: string) {
 const id=raw==='me' ? viewer?.id : /^\d+$/.test(raw)?Number(raw):0;
 if(!id||!Number.isSafeInteger(id)) throw createError({statusCode:raw==='me'?401:404,statusMessage:'Profile unavailable'});
 const db=profileDb();
 const row=db.prepare('SELECT id,name,city,college,group_name,profile,role,moderator,event_organizer FROM accounts WHERE id=? AND blocked=0').get(id);
 const own=viewer?.id===id;
 const data=row ? JSON.parse(String(row.profile)) : null;
 if(!row||(!own&&(row.role!=='student'||(!row.moderator&&data.directoryVisible!==true))))throw createError({statusCode:404,statusMessage:'Profile unavailable'});
 return {db,row,data,id,own};
}

export function studentProfile(viewer: ReturnType<typeof currentAccount>, raw: string): StudentProfile {
 const {db,row,data,id,own}=profileAccess(viewer,raw);
 const connections=db.prepare(`SELECT
   (SELECT count(*) FROM campus_follows f JOIN accounts a ON a.id=f.follower_id AND a.blocked=0 WHERE f.author_id=:id) AS followers,
   (SELECT count(*) FROM campus_follows f JOIN accounts a ON a.id=f.author_id AND a.blocked=0 WHERE f.follower_id=:id
     AND a.role='student' AND (a.moderator=1 OR json_extract(a.profile, '$.directoryVisible')=1)) AS following,
   EXISTS(SELECT 1 FROM campus_follows WHERE follower_id=:viewer AND author_id=:id) AS subscribed,
   (SELECT muted FROM campus_follows WHERE follower_id=:viewer AND author_id=:id) AS subscriptionMuted,
   EXISTS(SELECT 1 FROM campus_follows WHERE follower_id=:id AND author_id=:viewer) AS followsViewer
 `).get({id,viewer:viewer?.id ?? 0});
 const relation=viewer&&!own?db.prepare('SELECT status,requester FROM campus_friendships WHERE user_a=min(?,?) AND user_b=max(?,?)').get(viewer.id,id,viewer.id,id):undefined;
 const relationship=relation?.status==='accepted'?'friend':relation?.status==='pending'?(Number(relation.requester)===viewer?.id?'outgoing':'incoming'):'none';
 const participation=db.prepare('SELECT catalog,entry_id AS id,action,status,created_at AS createdAt FROM campus_participation WHERE account_id=?').all(id).map(r=>({catalog:r.catalog as CampusParticipation['catalog'],id:String(r.id),action:r.action as CampusParticipation['action'],status:String(r.status),createdAt:String(r.createdAt)}));
 const publicProject=(item:ReturnType<typeof opportunities>[number])=>!item.demo&&!item.hidden&&!['Черновик','На модерации','Отклонена','Архив'].includes(item.status||'');
 const projects=opportunities('projects').filter(item=>publicProject(item)&&(item.owner===id||participation.some(p=>(own||data.portfolioVisible===true)&&p.catalog==='projects'&&p.id===item.id&&p.action==='apply'&&p.status==='accepted')));
 const ideas=opportunities('initiatives').filter(item=>!item.demo&&item.owner===id&&(own||!['На модерации','Отклонена'].includes(item.status||'')));
 const events=own||data.shareEvents===true?opportunities('events').filter(item=>!item.demo&&participation.some(p=>p.catalog==='events'&&p.id===item.id&&p.action==='register'&&p.status==='active')):[];
 const grants=db.prepare("SELECT entry_id FROM campus_participation WHERE account_id=? AND catalog='achievements' AND action='award' AND status='accepted'").all(id);
 const achievements=own||data.portfolioVisible===true?opportunities('achievements').filter(item=>!item.demo&&!item.hidden&&grants.some(grant=>grant.entry_id===item.id)):[];
 const canSeeFriends=own||data.shareFriends===true;
 const friends=canSeeFriends?db.prepare(`
   SELECT a.id,a.name,a.city,a.profile FROM campus_friendships f JOIN accounts a ON a.id=CASE WHEN f.user_a=:id THEN f.user_b ELSE f.user_a END
   WHERE (f.user_a=:id OR f.user_b=:id) AND f.status='accepted' AND a.blocked=0 AND (:own=1 OR json_extract(a.profile,'$.directoryVisible')=1)
   ORDER BY a.name
 `).all({id,own:Number(own)}).map(r=>({id:Number(r.id),name:String(r.name),avatar:String(JSON.parse(String(r.profile)).avatar||''),city:String(r.city),program:JSON.parse(String(r.profile)).directoryVisible===true?String(JSON.parse(String(r.profile)).specialization||JSON.parse(String(r.profile)).program||''):''})):[];
 const communities=own||data.shareCommunities===true?db.prepare('SELECT m.slug,c.title,m.city FROM community_members m JOIN discussion_categories c ON c.slug=m.slug WHERE m.account_id=? AND c.enabled=1').all(id).map(r=>({slug:String(r.slug),title:String(r.title),city:String(r.city)})):[];
 const custom=db.prepare('SELECT updated_at FROM campus_profile_covers WHERE account_id=?').get(id);
 const cover=data.cover==='custom'&&custom?'custom':isProfileCover(data.cover)?data.cover:defaultCover;
 const tags=(value:unknown)=>String(value||'').split(',').map(s=>s.trim()).filter(Boolean);
 return {id, followers: Number(connections?.followers), followingCount: Number(connections?.following),
  subscribed: Boolean(connections?.subscribed), subscriptionMuted: Boolean(connections?.subscriptionMuted), followsViewer: Boolean(connections?.followsViewer), moderator:!!row.moderator,organizer:!!row.event_organizer,name:String(row.name),avatar:String(data.avatar||''),city:String(row.city),college:String(row.college),group:own||data.shareStudyGroup===true?String(row.group_name):'',program:String(data.specialization||data.program||''),course:String(data.course||''),about:String(data.about||''),skills:tags(data.skills),interests:tags(data.interests),link:(own||data.portfolioVisible===true)&&typeof data.link==='string'&&data.link.startsWith('https://')?data.link:'',cover,coverVersion:cover==='custom'?String(custom?.updated_at):undefined,own,relationship,canMessage:!!viewer&&!own,directoryVisible:data.directoryVisible===true,projects,friends,friendCount:canSeeFriends?friends.length:null,ideas,events,achievements,communities,applications:own?participation.filter(p=>p.action==='apply'):[]};
}
