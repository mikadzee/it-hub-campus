import { friendDb } from '../../../utils/campus-friends';
export default defineEventHandler(async event=>{
 const account=requireCampusAccount(event);
 const input=await readBody(event);
 const peer=Number(input?.peer);
 if(!Number.isSafeInteger(peer)||peer<1||peer===account.id) throw createError({statusCode:400,statusMessage:'Invalid recipient'});
 const db=friendDb();
 const [a,b]=[peer,account.id].sort((x,y)=>x-y);
 const existing=db.prepare('SELECT * FROM campus_friendships WHERE user_a=? AND user_b=?').get(a!,b!);
 const incoming=existing?.status==='pending'&&Number(existing.requester)===peer;
 const outgoing=existing?.status==='pending'&&Number(existing.requester)===account.id;
 const recipient=db.prepare('SELECT profile FROM accounts WHERE id=? AND blocked=0 AND role=\'student\'').get(peer);
 if(input.action==='request'&&!existing&&recipient&&JSON.parse(String(recipient.profile)).directoryVisible===true){
   db.prepare('INSERT INTO campus_friendships VALUES(?,?,?,?,?)').run(a!,b!,account.id,'pending',new Date().toISOString());
   if(JSON.parse(String(recipient.profile)).opportunityAlerts!==false) db.prepare('INSERT INTO campus_notifications(account_id,title,path,created_at) VALUES(?,?,?,?)').run(peer,account.name+' хочет добавить вас в друзья','/friends',new Date().toISOString());
 } else if(input.action==='accept'&&incoming&&recipient) {
   db.prepare('UPDATE campus_friendships SET status=\'accepted\' WHERE user_a=? AND user_b=?').run(a!,b!);
   if(JSON.parse(String(recipient.profile)).opportunityAlerts!==false) db.prepare('INSERT INTO campus_notifications(account_id,title,path,created_at) VALUES(?,?,?,?)').run(peer,account.name+' принял(а) заявку в друзья','/friends',new Date().toISOString());
 } else if((input.action==='decline'&&incoming)||(input.action==='cancel'&&outgoing)||(input.action==='remove'&&existing?.status==='accepted')){
   db.prepare('DELETE FROM campus_friendships WHERE user_a=? AND user_b=?').run(a!,b!);
 } else throw createError({statusCode:409,statusMessage:'Invalid friendship transition'});
 return {ok:true};
});
