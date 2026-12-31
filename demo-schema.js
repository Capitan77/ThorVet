// Browser-only cryptography for demonstration accounts. Never a server-side security boundary.
const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const unhex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
export const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export const hashToken=async s=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
async function derive(s,salt){const k=await crypto.subtle.importKey('raw',encoder.encode(s),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(salt),iterations:120000},k,256));}
export async function passwordHash(s){const salt=hex(crypto.getRandomValues(new Uint8Array(16)));return salt+':'+await derive(s,salt);}
export async function checkPassword(s,h){if(!h||!s)return false;const [salt,hash]=h.split(':');return await derive(s,salt)===hash;}
export const now = () => new Date().toISOString();
export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function dayOffset(n){const d=new Date(today()+'T12:00:00-05:00');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export async function initializeDB(db){
 db.exec('PRAGMA foreign_keys=ON;');
 db.exec(`
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,role TEXT NOT NULL CHECK(role IN ('client','admin')),first TEXT NOT NULL,last TEXT NOT NULL,email TEXT NOT NULL UNIQUE COLLATE NOCASE,phone TEXT NOT NULL DEFAULT '',password TEXT,verified INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 1,clinical INTEGER NOT NULL DEFAULT 0,theme TEXT NOT NULL DEFAULT 'auto',notify INTEGER NOT NULL DEFAULT 1,avatar TEXT NOT NULL DEFAULT '',created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tokens(token TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),kind TEXT NOT NULL,expires INTEGER NOT NULL,payload TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS pets(id INTEGER PRIMARY KEY,owner_id INTEGER NOT NULL REFERENCES users(id),name TEXT NOT NULL,species TEXT NOT NULL,breed TEXT NOT NULL DEFAULT '',sex TEXT NOT NULL,birth TEXT NOT NULL DEFAULT '',photo TEXT NOT NULL DEFAULT '',allergies TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1,created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS services(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,price INTEGER NOT NULL CHECK(price>=0),duration INTEGER NOT NULL CHECK(duration>0),active INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS appointments(id INTEGER PRIMARY KEY,pet_id INTEGER NOT NULL REFERENCES pets(id),service_id INTEGER NOT NULL REFERENCES services(id),service_name TEXT NOT NULL,price INTEGER NOT NULL,duration INTEGER NOT NULL,day TEXT NOT NULL,time TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL,notes TEXT NOT NULL DEFAULT '',created TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS appointments_day ON appointments(day,time);
 CREATE TABLE IF NOT EXISTS blocks(id INTEGER PRIMARY KEY,day TEXT NOT NULL,start TEXT NOT NULL,end TEXT NOT NULL,reason TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS visits(id INTEGER PRIMARY KEY,pet_id INTEGER NOT NULL REFERENCES pets(id),appointment_id INTEGER UNIQUE REFERENCES appointments(id),author_id INTEGER NOT NULL REFERENCES users(id),day TEXT NOT NULL,weight REAL,temperature REAL,diagnosis TEXT NOT NULL,observations TEXT NOT NULL,treatment TEXT NOT NULL,recipe TEXT NOT NULL,followup TEXT NOT NULL DEFAULT '',published INTEGER NOT NULL DEFAULT 1,created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS attachments(id INTEGER PRIMARY KEY,visit_id INTEGER NOT NULL REFERENCES visits(id),name TEXT NOT NULL,mime TEXT NOT NULL,data BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS vaccines(id INTEGER PRIMARY KEY,pet_id INTEGER NOT NULL REFERENCES pets(id),visit_id INTEGER REFERENCES visits(id),name TEXT NOT NULL,day TEXT NOT NULL,next TEXT NOT NULL,lot TEXT NOT NULL DEFAULT '',created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS providers(id INTEGER PRIMARY KEY,name TEXT NOT NULL,contact TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,category TEXT NOT NULL,price INTEGER NOT NULL,minimum INTEGER NOT NULL,provider_id INTEGER REFERENCES providers(id),active INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS lots(id INTEGER PRIMARY KEY,product_id INTEGER NOT NULL REFERENCES products(id),code TEXT NOT NULL,expiry TEXT NOT NULL DEFAULT '',quantity INTEGER NOT NULL CHECK(quantity>=0),UNIQUE(product_id,code));
 CREATE TABLE IF NOT EXISTS movements(id INTEGER PRIMARY KEY,lot_id INTEGER NOT NULL REFERENCES lots(id),delta INTEGER NOT NULL,reason TEXT NOT NULL,created TEXT NOT NULL,author_id INTEGER REFERENCES users(id));
 CREATE TABLE IF NOT EXISTS charges(id INTEGER PRIMARY KEY,owner_id INTEGER NOT NULL REFERENCES users(id),appointment_id INTEGER UNIQUE REFERENCES appointments(id),description TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>=0),void INTEGER NOT NULL DEFAULT 0,created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY,charge_id INTEGER NOT NULL REFERENCES charges(id),amount INTEGER NOT NULL CHECK(amount>0),method TEXT NOT NULL,created TEXT NOT NULL,refunded INTEGER NOT NULL DEFAULT 0,refund_reason TEXT NOT NULL DEFAULT '',refund_date TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY,description TEXT NOT NULL,category TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS cash(id INTEGER PRIMARY KEY,opening INTEGER NOT NULL,opened TEXT NOT NULL,closed TEXT,actual INTEGER,expected INTEGER);
 CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),kind TEXT NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL,target TEXT NOT NULL,read INTEGER NOT NULL DEFAULT 0,created TEXT NOT NULL,dedupe TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id),action TEXT NOT NULL,detail TEXT NOT NULL,created TEXT NOT NULL);
 `);
 const get=(q,...p)=>db.prepare(q).get(...p), run=(q,...p)=>db.prepare(q).run(...p);
 if(!get('SELECT id FROM users LIMIT 1')){
  db.exec('BEGIN');try{
  const insertUser=async (role,first,last,email,phone,pass,clinical=0)=>Number(run('INSERT INTO users(role,first,last,email,phone,password,verified,clinical,created) VALUES(?,?,?,?,?,?,1,?,?)',role,first,last,email,phone,await passwordHash(pass),clinical,now()).lastInsertRowid);
  const admin=await insertUser('admin','Camila','Torres','admin@thorvet.test','999000001','ThorVet2026!',1);
  const client=await insertUser('client','Alex','Rivera','cliente@thorvet.test','999000002','ThorVet2026!');
  const other=await insertUser('client','María','Santos','maria@thorvet.test','999000003','ThorVet2026!');
  run('INSERT INTO pets(owner_id,name,species,breed,sex,birth,allergies,created) VALUES(?,?,?,?,?,?,?,?)',client,'Thorfinn','Perro','Pastor alemán','Macho','2022-05-14','',now());
  run('INSERT INTO pets(owner_id,name,species,breed,sex,birth,created) VALUES(?,?,?,?,?,?,?)',client,'Luna','Gato','Mestiza','Hembra','2024-03-12',now());
  run('INSERT INTO pets(owner_id,name,species,breed,sex,birth,created) VALUES(?,?,?,?,?,?,?)',other,'Milo','Conejo','Mestizo','Macho','2024-10-10',now());
  for(const s of [['Consulta general',6000,30],['Vacunación',4500,30],['Control de seguimiento',3500,30],['Desparasitación',4000,30],['Evaluación dental',8000,45]])run('INSERT INTO services(name,price,duration) VALUES(?,?,?)',...s);
  for(const a of [[1,1,dayOffset(1),'10:00','Control de rutina','Confirmada'],[2,2,dayOffset(2),'11:30','Vacuna anual','Pendiente'],[3,1,today(),'09:00','Revisión general','Confirmada']]){const s=get('SELECT * FROM services WHERE id=?',a[1]);run('INSERT INTO appointments(pet_id,service_id,service_name,price,duration,day,time,reason,status,created) VALUES(?,?,?,?,?,?,?,?,?,?)',a[0],a[1],s.name,s.price,s.duration,...a.slice(2),now());}
  run('INSERT INTO visits(pet_id,author_id,day,weight,temperature,diagnosis,observations,treatment,recipe,followup,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)',1,admin,dayOffset(-15),32.4,38.4,'Control preventivo','Paciente activo. Evaluación de rutina.','Mantener alimentación y actividad habitual.','Sin prescripción.',dayOffset(30),now());
  run('INSERT INTO vaccines(pet_id,name,day,next,lot,created) VALUES(?,?,?,?,?,?)',1,'Vacuna antirrábica',dayOffset(-330),dayOffset(35),'DEMO-01',now());
  run('INSERT INTO providers(name,contact) VALUES(?,?)','Distribuidora Vet (demo)','proveedor@thorvet.test');
  for(const p of [['Vacuna antirrábica','Vacunas',4500,5,12],['Jeringa 3 ml','Insumos',200,10,40],['Alimento adulto 3 kg','Alimentos',6500,5,4],['Antiparasitario','Medicamentos',2500,5,18]]){const r=run('INSERT INTO products(name,category,price,minimum,provider_id) VALUES(?,?,?,?,1)',...p.slice(0,4));const l=run('INSERT INTO lots(product_id,code,expiry,quantity) VALUES(?,?,?,?)',Number(r.lastInsertRowid),'DEMO-'+r.lastInsertRowid,dayOffset(p[0]==='Antiparasitario'?20:180),p[4]);run('INSERT INTO movements(lot_id,delta,reason,created,author_id) VALUES(?,?,?,?,?)',Number(l.lastInsertRowid),p[4],'Inventario inicial',now(),admin);}
  const c=Number(run('INSERT INTO charges(owner_id,description,amount,created) VALUES(?,?,?,?)',client,'Consulta preventiva de Thorfinn',6000,now()).lastInsertRowid);run('INSERT INTO payments(charge_id,amount,method,created) VALUES(?,?,?,?)',c,6000,'Tarjeta',now());run('INSERT INTO charges(owner_id,description,amount,created) VALUES(?,?,?,?)',client,'Control de salud · Luna',3500,now());
  run('INSERT INTO notifications(user_id,kind,title,body,target,created) VALUES(?,?,?,?,?,?)',client,'Citas','Tu cita está confirmada','Thorfinn tiene una consulta programada.','citas/1',now());
  for(const [k,v] of Object.entries({name:'ThorVet',address:'Lima, Perú · clínica ficticia',phone:'',open:'09:00',close:'18:00',days:'1,2,3,4,5,6',cancelHours:'2',reminders:'1',currency:'PEN'}))run('INSERT INTO settings(key,value) VALUES(?,?)',k,v);
  db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 }
 return db;
}
