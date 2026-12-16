import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash, randomBytes, scryptSync, timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';

const port=Number(process.env.PORT||8080), host=process.env.HOST||'127.0.0.1';
const db=new DatabaseSync(process.env.SESSIONLAB_DB||'sessionlab.sqlite');
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL,pass TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN('teacher','student')),last INTEGER,seen INTEGER DEFAULT 0,attempts INTEGER DEFAULT 0,correct INTEGER DEFAULT 0,exams INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);`);
const derive=(p,s)=>scryptSync(p,s,32).toString('hex');
const seal=p=>{const s=randomBytes(16).toString('hex');return s+':'+derive(p,s)};
const equal=(a,b)=>{const A=Buffer.from(String(a)),B=Buffer.from(String(b));return A.length===B.length&&timingSafeEqual(A,B)};
const check=(p,s)=>{let [salt,h]=s.split(':');return equal(derive(p,salt),h)};
const hash=s=>createHash('sha256').update(s).digest('hex');
const name=process.env.SESSIONLAB_TEACHER, pass=process.env.SESSIONLAB_TEACHER_PASSWORD, invite=process.env.SESSIONLAB_INVITE_CODE;
if(name&&pass){if(pass.length<12)throw new Error('Set a teacher password of at least 12 characters.');db.prepare("INSERT OR IGNORE INTO users(name,pass,role) VALUES (?,?,'teacher')").run(name,seal(pass));}
const dummy=seal('not-a-real-account'), files={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/style.css':['style.css','text/css'],'/course.js':['course.js','text/javascript'],'/engine.js':['engine.js','text/javascript'],'/app.js':['app.js','text/javascript'],'/lab.js':['lab.js','text/javascript']};
const attempts=new Map();
function limited(ip){const now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);let a=attempts.get(ip);if(!a){a={n:0,until:now+60000};attempts.set(ip,a);}return ++a.n>10;}
function reply(r,code,value){r.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});r.end(JSON.stringify(value));}
async function body(req){if((req.headers['content-type']||'').split(';')[0]!=='application/json')throw Error('Expected JSON');let a=[],n=0;for await(const c of req){n+=c.length;if(n>12000)throw Error('Too large');a.push(c)}let v=JSON.parse(Buffer.concat(a).toString('utf8'));if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Expected object');return v;}
const csv=s=>'"'+String(/^[\s]*[=+\-@]/.test(String(s))?"'"+s:s).replaceAll('"','""')+'"';
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','same-origin');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 let url;try{url=new URL(req.url,'http://localhost')}catch{return reply(res,400,{error:'URL'});}
 let route=url.pathname;
 try{
 if(!route.startsWith('/api/')){
   let f=Object.hasOwn(files,route)?files[route]:null;
   if(!f||!['GET','HEAD'].includes(req.method))return reply(res,404,{error:'Not found'});
   res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8'});return res.end(req.method==='HEAD'?undefined:readFileSync(new URL(f[0],import.meta.url)));
 }
 const raw=(req.headers.cookie||'').match(/(?:^|;\s*)sl=([a-f0-9]{64})(?:;|$)/)?.[1];
 const user=raw&&db.prepare('SELECT users.id,users.name,users.role FROM sessions JOIN users ON users.id=sessions.uid WHERE token=? AND expires>?').get(hash(raw),Date.now());
 if(req.method==='GET'&&route==='/api/me')return reply(res,200,{user:user?{name:user.name,role:user.role}:null});
 if(req.method==='GET'&&(route==='/api/roster'||route==='/api/roster.csv')){
   if(user?.role!=='teacher')return reply(res,403,{error:'Forbidden'});
   const students=db.prepare("SELECT name,last,seen,attempts,correct,exams FROM users WHERE role='student' ORDER BY name").all();
   if(route.endsWith('.csv')){res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="sessionlab.csv"','Cache-Control':'no-store'});return res.end('\ufeffname,last,seen,attempts,correct,exams\n'+students.map(s=>[s.name,s.last?new Date(s.last).toISOString():'',s.seen,s.attempts,s.correct,s.exams].map(csv).join(',')).join('\n'));}
   return reply(res,200,{students});
 }
 if(req.method!=='POST')return reply(res,404,{error:'Not found'});
 if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return reply(res,403,{error:'Origin'});
 const data=await body(req);
 if(route==='/api/join'||route==='/api/login'){
   if(limited(req.socket.remoteAddress))return reply(res,429,{error:'Try later'});
   let {name,password}=data;
   if(typeof name!=='string'||typeof password!=='string'||name.length>40||password.length>128||password.length<10)return reply(res,400,{error:'Invalid credentials'});
   name=name.trim().normalize('NFKC');if(!/^[\p{L}\p{N}][\p{L}\p{N}_. -]{1,39}$/u.test(name))return reply(res,400,{error:'Invalid credentials'});
   if(route==='/api/join'){
     if(!invite||invite.length<12||!equal(data.invite,invite)||data.consent!=='on')return reply(res,403,{error:'Invite required'});
     try{db.prepare("INSERT INTO users(name,pass,role) VALUES (?,?,'student')").run(name,seal(password))}catch{return reply(res,409,{error:'Account unavailable'});}
     return reply(res,201,{ok:true});
   }
   const person=db.prepare('SELECT id,pass FROM users WHERE name=?').get(name);
   if(!check(password,person?.pass||dummy)||!person)return reply(res,401,{error:'Invalid credentials'});
   const token=randomBytes(32).toString('hex'), expires=Date.now()+7*86400e3;
   db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(token),person.id,expires);db.prepare('UPDATE users SET last=? WHERE id=?').run(Date.now(),person.id);
   res.setHeader('Set-Cookie','sl='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800'+(process.env.COOKIE_SECURE==='1'?'; Secure':''));
   return reply(res,200,{ok:true});
 }
 if(route==='/api/logout'){if(raw)db.prepare('DELETE FROM sessions WHERE token=?').run(hash(raw));res.setHeader('Set-Cookie','sl=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+(process.env.COOKIE_SECURE==='1'?'; Secure':''));return reply(res,200,{ok:true});}
 if(route==='/api/progress'){
   if(user?.role!=='student')return reply(res,403,{error:'Forbidden'});
   const {seen,attempts,correct,exams}=data;
   if(![seen,attempts,correct,exams].every(x=>Number.isInteger(x)&&x>=0&&x<1e6)||seen>90||correct>attempts)return reply(res,400,{error:'Invalid counts'});
   db.prepare('UPDATE users SET seen=?,attempts=?,correct=?,exams=? WHERE id=? AND (attempts <= ? AND exams <= ? AND seen <= ?)').run(seen,attempts,correct,exams,user.id,attempts,exams,seen);
   return reply(res,200,{ok:true});
 }
 return reply(res,404,{error:'Not found'});
 }catch{if(!res.headersSent)reply(res,400,{error:'Request rejected'});else res.end();}
});
server.listen(port,host,()=>console.log('SessionLab ready on http://'+host+':'+port));
