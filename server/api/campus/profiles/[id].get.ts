import { studentProfile } from '../../../utils/student-profile';
export default defineEventHandler(event=>{
 setResponseHeader(event,'Cache-Control','private, no-store');
 return studentProfile(currentAccount(event),getRouterParam(event,'id')||'');
});
