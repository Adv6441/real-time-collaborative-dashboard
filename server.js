const express=require('express'), {Pool}=require('pg'), jwt=require('jsonwebtoken'), bcrypt=require('bcryptjs');
const app=express(), server=require('http').createServer(app), io=require('socket.io')(server);
const db=new Pool({connectionString:process.env.DATABASE_URL});
const secret=process.env.JWT_SECRET;
if(!secret || secret.length<32) throw Error('Set JWT_SECRET to at least 32 characters');
app.use(express.json());
app.use(express.static('public'));
app.use('/react',express.static('node_modules/react/umd'));
app.use('/react-dom',express.static('node_modules/react-dom/umd'));
const wrap = fn =>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
function auth(req,res,next){try{req.user=jwt.verify((req.headers.authorization||'').split(' ')[1],secret);next()}catch{res.sendStatus(401)}}
app.post('/api/register',wrap(async(req,res)=> {
  const {email,password}=req.body;if(typeof email!=='string'||typeof password!=='string'||password.length<8)return res.sendStatus(400);
  await db.query('INSERT INTO users(email,password) VALUES($1,$2)',[email.toLowerCase(),await bcrypt.hash(password,12)]);
  res.sendStatus(201)
}));
app.post('/api/login',wrap(async(req,res)=> {
  const {email,password}=req.body;
const {rows}=await db.query('SELECT * FROM users WHERE email=$1',[String(email).toLowerCase()]);if(!rows[0]||typeof password!=='string'||!await bcrypt.compare(password,rows[0].password))return res.sendStatus(401);
  res.json({token:jwt.sign({id:rows[0].id},secret,{expiresIn:'2h'})})
}));
io.use((socket,next)=> {
  try{jwt.verify(socket.handshake.auth.token,secret);next()}catch{next(Error('Unauthorized'))}});
app.get('/api/tasks',auth,wrap(async(req,res)=>res.json((await db.query('SELECT * FROM tasks ORDER BY id')).rows)));
app.post('/api/tasks',auth,wrap(async(req,res)=> {
  const title=req.body.title;if(typeof title!=='string'||!title.trim()||title.length>200)return res.sendStatus(400);
  await db.query('INSERT INTO tasks(title) VALUES($1)',[title.trim()]);
  io.emit('changed');
  res.sendStatus(201)
}));
app.patch('/api/tasks/:id',auth,wrap(async(req,res)=> {
  if(typeof req.body.done!=='boolean')return res.sendStatus(400);
const r=await db.query('UPDATE tasks SET done=$1 WHERE id=$2',[req.body.done,req.params.id]);if(!r.rowCount)return res.sendStatus(404);
  io.emit('changed');
  res.sendStatus(204)
}));
app.delete('/api/tasks/:id',auth,wrap(async(req,res)=> {
  const r=await db.query('DELETE FROM tasks WHERE id=$1',[req.params.id]);if(!r.rowCount)return res.sendStatus(404);
  io.emit('changed');
  res.sendStatus(204)
}));
app.use((err,req,res,next)=> {
  console.error(err.message);
  res.sendStatus(err.code==='23505'?409:500)});
(async()=> {
  await db.query('CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL); CREATE TABLE IF NOT EXISTS tasks(id SERIAL PRIMARY KEY,title TEXT NOT NULL,done BOOLEAN DEFAULT FALSE NOT NULL)');server.listen(3000,()=>console.log('http://localhost:3000'))})().catch(e=> {
  console.error(e);process.exit(1)});
