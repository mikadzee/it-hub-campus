import { campusFriends } from '../../../utils/campus-people';
export default defineEventHandler(event => {
 const city=getQuery(event).city;
 return campusFriends(currentAccount(event), typeof city === 'string' ? city : '');
});
