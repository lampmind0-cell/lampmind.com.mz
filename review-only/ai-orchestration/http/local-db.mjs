import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
export function localDb({now=Date.now(),accountUsed=33,actors=['actor0001','actor0002'],dailyRequests=10,credits=100,file=':memory:'}={}){
 const sql=new DatabaseSync(file);sql.exec(readFileSync(new URL('../meter.REVIEW_ONLY.sql',import.meta.url),'utf8'));
 const day=new Date(now).toISOString().slice(0,10);
 sql.prepare("INSERT INTO ai_review_provider VALUES('cloudflare','cloudflare_fixture',1,?,?,?,?,?,?,?)").run(day,now,accountUsed,6800,1000,4096000,512000);
 for(const m of ['cf-mistral','cf-granite','cf-flux'])sql.prepare("INSERT INTO ai_review_model VALUES('cloudflare',?)").run(m);
 for(const a of actors){sql.prepare('INSERT INTO ai_review_plan VALUES(?,?,?,?,?,?,?)').run('tenant001',a,1,credits,dailyRequests,250,2);for(const s of ['chatbot','website','document','slides','image'])sql.prepare('INSERT INTO ai_review_entitlement VALUES(?,?,?)').run('tenant001',a,s)}
 const db={prepare(q){return {bind(...v){return {async run(){return {meta:{changes:Number(sql.prepare(q).run(...v).changes)}}}}}}}};
 return {db,sql};
}
