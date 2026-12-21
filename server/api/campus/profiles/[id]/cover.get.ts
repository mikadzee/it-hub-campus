import { profileAccess } from '../../../../utils/student-profile';
export default defineEventHandler(event=>{
 const {db,id}=profileAccess(currentAccount(event),getRouterParam(event,'id')||'');
 const row=db.prepare('SELECT image FROM campus_profile_covers WHERE account_id=?').get(id);
 if(!row||!(row.image instanceof Uint8Array))throw createError({statusCode:404,statusMessage:'Cover not found'});
 setResponseHeader(event,'Content-Type','image/jpeg');
 setResponseHeader(event,'X-Content-Type-Options','nosniff');
 setResponseHeader(event,'Cache-Control','private, no-store');
 return Buffer.from(row.image);
});
