import { isProfileCover } from '#shared/profile-covers';
import { profileDb } from '../../utils/student-profile';

// The client re-encodes uploads into a bounded JPEG. Validate actual frame dimensions too.
export default defineEventHandler(async event=>{
 const account=requireCampusAccount(event);
 const length=Number(getRequestHeader(event,'content-length')||0);
 if(length>2_810_000)throw createError({statusCode:413,statusMessage:'Cover too large'});
 const body=await readBody(event);
 const choice=body?.cover;
 const db=profileDb(), profile=JSON.parse(account.profile);
 let image:Buffer|undefined;
 if(choice==='custom'){
  if(typeof body.image!=='string'||body.image.length>2_800_000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.image))throw createError({statusCode:400,statusMessage:'Invalid JPEG'});
  image=Buffer.from(body.image.split(',')[1]!,'base64');
  const dimensions=jpegDimensions(image);
  if(image.length>2_000_000||!dimensions||dimensions.width<320||dimensions.height<120||dimensions.width>2000||dimensions.height>1000||image.at(-2)!==255||image.at(-1)!==217)throw createError({statusCode:400,statusMessage:'Invalid image dimensions or size'});
 }else if(!isProfileCover(choice))throw createError({statusCode:400,statusMessage:'Invalid cover'});
 db.exec('BEGIN IMMEDIATE');
 try{
  if(image)db.prepare('INSERT INTO campus_profile_covers VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET image=excluded.image,updated_at=excluded.updated_at').run(account.id,image,new Date().toISOString());
  else db.prepare('DELETE FROM campus_profile_covers WHERE account_id=?').run(account.id);
  profile.cover=choice;
  db.prepare('UPDATE accounts SET profile=? WHERE id=?').run(JSON.stringify(profile),account.id);
  db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error;}
 return {ok:true};
});
