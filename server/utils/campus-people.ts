import type { CampusFriend } from '#shared/opportunities';
import { friendDb } from './campus-friends';
export function campusFriends(account: ReturnType<typeof currentAccount>, city: string): CampusFriend[] {
 if (!account) return [];
 const db = friendDb();
 const own = JSON.parse(account.profile);
 const sharedProject = db.prepare("SELECT 1 FROM campus_participation p JOIN campus_participation q ON q.catalog=p.catalog AND q.entry_id=p.entry_id JOIN campus_opportunities o ON o.id=p.entry_id AND o.archived=0 WHERE p.catalog='projects' AND p.action='apply' AND q.action='apply' AND p.status='accepted' AND q.status='accepted' AND p.account_id=? AND q.account_id=? LIMIT 1");
 return db.prepare(`
 SELECT a.id,a.name,a.city,a.college,a.group_name,a.profile,f.status,f.requester
 FROM accounts a LEFT JOIN campus_friendships f ON f.user_a=min(a.id,:id) AND f.user_b=max(a.id,:id)
 WHERE a.id<>:id AND a.blocked=0 AND a.role='student'
 AND (f.status IS NOT NULL OR (json_extract(a.profile,'$.directoryVisible')=1 AND (:city='' OR a.city=:city)))
 ORDER BY CASE WHEN f.status='accepted' THEN 0 WHEN f.status='pending' THEN 1 ELSE 2 END,
 CASE WHEN a.city=:ownCity THEN 0 ELSE 1 END,a.name
 `).all({id:account.id,city,ownCity:account.city}).map(row=>{
   const profile=JSON.parse(String(row.profile));
   const state: CampusFriend['state']=row.status==='accepted'?'friend':row.status==='pending'?(Number(row.requester)===account.id?'outgoing':'incoming'):'none';
   const tags = (value: unknown) => String(value || '').split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean);
   const overlap = (left: unknown, right: unknown) => tags(left).filter(tag => tags(right).includes(tag));
   const visible = profile.directoryVisible === true;
   const sharedSkills = visible ? overlap(own.skills,profile.skills) : [];
   const sharedInterests = visible ? overlap(own.interests,profile.interests) : [];
   const sameGroup = visible && profile.shareStudyGroup === true && !!account.group_name && row.group_name === account.group_name && row.city === account.city && row.college === account.college;
   const program = String(profile.specialization || profile.program || '');
   const sharedProgram = visible && !!program && program === String(own.specialization || own.program || '');
   const commonProject = visible && !!sharedProject.get(account.id,Number(row.id));
   const reason = commonProject ? 'Общий проект' : sameGroup ? 'Твоя учебная группа' : sharedSkills.length ? 'Общие навыки: ' + sharedSkills.slice(0,2).join(', ') : sharedInterests.length ? 'Общие интересы: ' + sharedInterests.slice(0,2).join(', ') : sharedProgram ? 'Общее направление' : row.city === account.city ? 'Твой город' : 'Студент кампуса';
   return {id:Number(row.id),name:String(row.name),avatar:String(profile.avatar||''),city:String(row.city),college:String(row.college),state,
     about:profile.directoryVisible===true?String(profile.about||''):'',
     skills:profile.directoryVisible===true?String(profile.skills||''):'',interests:visible?String(profile.interests||''):'',program:profile.directoryVisible===true?String(profile.specialization||profile.program||''):'',sameCity:row.city===account.city,reason,matchScore:(commonProject?10:0)+(sameGroup?8:0)+sharedSkills.length*3+sharedInterests.length*2+(sharedProgram?3:0)+(row.city===account.city?2:0)};
 });
}
