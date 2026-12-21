import { opportunityDb } from './opportunity-store';
export function friendDb() {
 const db = opportunityDb();
 db.exec(`CREATE TABLE IF NOT EXISTS campus_friendships (
   user_a INTEGER NOT NULL REFERENCES accounts(id), user_b INTEGER NOT NULL REFERENCES accounts(id),
   requester INTEGER NOT NULL REFERENCES accounts(id), status TEXT NOT NULL CHECK(status IN('pending','accepted')),
   created_at TEXT NOT NULL, PRIMARY KEY(user_a,user_b), CHECK(user_a<user_b), CHECK(requester IN(user_a,user_b))
 )`);
 return db;
}
