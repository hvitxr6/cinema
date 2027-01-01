// Login com Discord e ingressos da conta. O segredo fica so na Cloudflare (DISCORD_SECRET).
const APP='1588359734006906922',SITE='https://gatonapipoca.pages.dev',API='https://discord.com/api/v10',MES=30*864e5;
const json=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...h}});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sorte=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const resumo=async t=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
const cookie=(r,n)=>(r.headers.get('cookie')||'').split(/;\s*/).find(c=>c.startsWith(n+'='))?.slice(n.length+1)||'';
const poe=(n,v,s)=>`${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${s}`;
const vai=(u,...cs)=>{const h=new Headers({location:u,'cache-control':'no-store'});cs.forEach(c=>h.append('set-cookie',c));return new Response(null,{status:302,headers:h})};
const conf=async(db,k)=>(await db.prepare('SELECT valor FROM config WHERE chave=?').bind(k).first())?.valor||'';
const texto=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').trim().slice(0,n);

export async function quem(req,db){const t=cookie(req,'__Host-gato');if(!/^[0-9a-f]{64}$/.test(t))return null;
 return await db.prepare('SELECT p.id,p.nome,p.foto FROM sessoes s JOIN pessoas p ON p.id=s.pessoa WHERE s.hash=? AND s.expira>?').bind(await resumo(t),Date.now()).first()}

// Deixa passar so o que um ingresso tem, no formato certo
const TEM=/^[a-z]{2,12}$/;
export function limpa(t){if(!t||typeof t!=='object')return null;const id=texto(t.id,24);if(!/^[\w]{3,24}$/.test(id))return null;
 const p=x=>({n:texto(x?.n,12)||'Sem nome',b:Math.min(99,Math.abs(x?.b|0)),c:Math.min(99,Math.abs(x?.c|0))}),n=(v,m)=>Math.max(0,Math.min(m,Math.round((+v||0)*100)/100));
 return {id,titulo:texto(t.titulo,80)||'Cinema',data:/^\d\d\/\d\d\/\d{4}$/.test(t.data)?t.data:'',hora:/^\d\dh\d\d$/.test(t.hora)?t.hora:'',lugar:t.lugar==='Cabine'?'Cabine':Math.max(1,Math.min(999,t.lugar|0)),turma:Math.max(1,Math.min(99,t.turma|0)),gente:(Array.isArray(t.gente)?t.gente:[]).slice(0,10).map(p),tema:TEM.test(t.tema)?t.tema:'padrao',carimbos:(Array.isArray(t.carimbos)?t.carimbos:[t.carimbo,t.carimbo2]).filter(c=>typeof c==='string'&&TEM.test(c)).slice(0,4),nota:n(t.nota,5),media:n(t.media,5),txt:texto(t.txt,140),ouro:/^[0-9a-f]{24}$/.test(t.ouro)?t.ouro:'',usado:texto(t.usado,40),num:Math.max(1,Math.min(9999,t.num|0)),p:p(t.p)}}

async function entrar({request,env}){const u=new URL(request.url),st=sorte(24),chave=texto(u.searchParams.get('chave'),64).replace(/[^0-9a-f]/g,'');
 const q=new URLSearchParams({client_id:APP,response_type:'code',redirect_uri:SITE+'/api/volta',scope:'identify guilds.members.read'+(chave?' guilds':''),state:st,prompt:chave?'consent':'none'});
 return vai('https://discord.com/oauth2/authorize?'+q,poe('__Host-volta',st+'.'+chave+'.'+(u.searchParams.get('para')==='cabine'?'cabine':''),600))}

async function volta({request,env}){const u=new URL(request.url),db=env.DB,[st,chave='',para='']=cookie(request,'__Host-volta').split('.'),some=poe('__Host-volta','',0);
 const fim=m=>vai(SITE+'/?login='+m,some);if(!st||st!==u.searchParams.get('state'))return fim('erro');const code=u.searchParams.get('code');if(!code)return fim('cancelou');
 const r=await fetch(API+'/oauth2/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:APP,client_secret:env.DISCORD_SECRET,grant_type:'authorization_code',code,redirect_uri:SITE+'/api/volta'})});
 if(!r.ok){console.log('token',r.status);return fim(r.status===401?'secret':'erro')}
 const tk=(await r.json()).access_token,pega=p=>fetch(API+p,{headers:{authorization:'Bearer '+tk}});
 const solta=()=>fetch(API+'/oauth2/token/revoke',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:APP,client_secret:env.DISCORD_SECRET,token:tk})}).catch(()=>{});
 const eu=await(await pega('/users/@me')).json();if(!/^\d{15,22}$/.test(eu.id||''))return fim('erro');
 const serv=await conf(db,'servidor');let nome=eu.global_name||eu.username,foto=eu.avatar?`https://cdn.discordapp.com/avatars/${eu.id}/${eu.avatar}.png?size=128`:'';
 const m=await pega(`/users/@me/guilds/${serv}/member`);if(m.status===404){await solta();return fim('fora')}if(!m.ok)return fim('erro');const d=await m.json();nome=d.nick||nome;if(d.avatar)foto=`https://cdn.discordapp.com/guilds/${serv}/users/${eu.id}/avatars/${d.avatar}.png?size=128`;
 // primeira vez do dono: tem que ter a chave e ser dono do servidor no Discord
 if(chave){const l=await(await pega('/users/@me/guilds')).json(),meu=Array.isArray(l)&&l.find(g=>g.id===serv&&g.owner);if(!meu||await resumo(chave)!==await conf(db,'chave'))return fim('dono');await db.batch([db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('dono',eu.id),db.prepare('DELETE FROM config WHERE chave=?').bind('chave')])}
 await solta();const t=sorte(32),a=Date.now();
 await db.batch([db.prepare('INSERT INTO pessoas VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,foto=excluded.foto,vista=excluded.vista').bind(eu.id,texto(nome,32)||'Sem nome',foto,a,a),db.prepare('DELETE FROM sessoes WHERE expira<?').bind(a),db.prepare('INSERT INTO sessoes VALUES (?,?,?)').bind(await resumo(t),eu.id,a+MES)]);
 return vai(SITE+(para==='cabine'?'/cabine':'/?login=ok'),some,poe('__Host-gato',t,MES/1000))}

async function ingressos(req,db,eu){
 if(req.method==='GET'){const {results}=await db.prepare('SELECT cod,dados FROM ingressos WHERE pessoa=? ORDER BY mudou LIMIT 300').bind(eu.id).all();return json(results.map(r=>({...JSON.parse(r.dados),cod:r.cod})))}
 const b=await req.text();if(b.length>200000)return json({erro:'grande'},413);let l;try{l=JSON.parse(b)}catch{return json({erro:'json'},400)}
 l=(Array.isArray(l)?l:[]).slice(0,200).map(limpa).filter(Boolean);const a=Date.now(),q=[];
 const tem=(await db.prepare('SELECT count(*) n FROM ingressos WHERE pessoa=?').bind(eu.id).first()).n;if(tem>1000)return json({erro:'cheio'},409);
 for(const t of l)q.push(db.prepare('INSERT INTO ingressos VALUES (?,?,?,?,?) ON CONFLICT(pessoa,sessao) DO UPDATE SET dados=excluded.dados,mudou=excluded.mudou').bind([...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join(''),eu.id,t.id,JSON.stringify(t),a));
 for(let i=0;i<q.length;i+=50)await db.batch(q.slice(i,i+50));return ingressos(new Request(req.url),db,eu)}

// Roleta: a lista e o sorteio sao um so para o servidor inteiro
async function roleta(req,db,eu){const le=async()=>{try{const d=JSON.parse(await conf(db,'roleta'));return {itens:d.itens||[],giro:d.giro||null}}catch{return {itens:[],giro:null}}},manda=d=>json({...d,giro:d.giro&&{...d.giro,ha:Date.now()-d.giro.quando}});
 const d=await le();if(req.method==='GET')return manda(d);const o=JSON.parse((await req.text()).slice(0,2000)),nome=texto(o.nome,40).replace(/\s+/g,' ');
 if(d.giro&&Date.now()-d.giro.quando<6000)return manda(d); // enquanto gira, ninguem mexe
 if(o.op==='poe'&&nome&&d.itens.length<24&&!d.itens.some(x=>x.toLowerCase()===nome.toLowerCase()))d.itens.push(nome);else if(o.op==='tira')d.itens=d.itens.filter(x=>x!==nome);
 else if(o.op==='gira'&&d.itens.length>1){const lim=Math.floor(2**32/d.itens.length)*d.itens.length;let r;do r=crypto.getRandomValues(new Uint32Array(1))[0];while(r>=lim);d.giro={id:Date.now().toString(36)+sorte(2),ganhou:d.itens[r%d.itens.length],itens:[...d.itens],por:eu.nome.slice(0,20),quando:Date.now()}}else return manda(d);
 await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('roleta',JSON.stringify(d)).run();return manda(d)}

export async function onRequest(ctx){const {request:req,env,params}=ctx,rota=(params.rota||[]).join('/'),m=req.method,db=env.DB;
 try{
  if(rota==='entrar'&&m==='GET')return await entrar(ctx);if(rota==='volta'&&m==='GET')return await volta(ctx);
  if(m!=='GET'&&req.headers.get('origin')!==new URL(req.url).origin)return json({erro:'origem'},403);
  if(rota.startsWith('i/')&&m==='GET'){const cod=rota.slice(2);if(!/^[a-z2-9]{8}$/.test(cod))return json({erro:'nao achei'},404);const r=await db.prepare('SELECT dados FROM ingressos WHERE cod=?').bind(cod).first();if(!r)return json({erro:'nao achei'},404);const t=JSON.parse(r.dados),eu=await quem(req,db);
   delete t.ouro;const ou=JSON.parse(r.dados).ouro;if(!eu)return json({...t,ouro:ou?'1':'',txt:'',gente:[],turma:t.turma,cod,publico:true});
   const {results}=await db.prepare('SELECT dados FROM ingressos WHERE sessao=? ORDER BY mudou LIMIT 30').bind(t.id).all();return json({...t,ouro:ou?'1':'',cod,notas:results.map(x=>JSON.parse(x.dados)).filter(x=>x.nota).map(x=>({p:x.p,nota:x.nota,txt:x.txt}))})}
  // o programinha do dono le com um codigo proprio; a cabine, logada, avisa o que esta passando
  if(rota==='agora'&&m==='GET'){const c=(req.headers.get('authorization')||'').replace(/^Bearer /,''),h=await conf(db,'presenca');if(!h||!c||await resumo(c)!==h)return json({erro:'codigo'},401);let a;try{a=JSON.parse(await conf(db,'agora'))}catch{}return json(a&&a.filme&&Date.now()-a.quando<100000?a:{filme:false})}
  const eu=await quem(req,db);if(rota==='eu'&&m==='GET'){if(!eu)return json({eu:null});return json({eu:{nome:eu.nome,temFoto:!!eu.foto,dono:eu.id===await conf(db,'dono')},sala:await conf(db,'sala')})}
  if(!eu)return json({erro:'entre primeiro'},401);
  if(rota==='foto'&&m==='GET'){if(!eu.foto||!eu.foto.startsWith('https://cdn.discordapp.com/'))return json({erro:'sem foto'},404);const r=await fetch(eu.foto);if(!r.ok||!/^image\//.test(r.headers.get('content-type')||''))return json({erro:'sem foto'},404);return new Response(r.body,{headers:{'content-type':r.headers.get('content-type'),'cache-control':'private, max-age=3600','x-content-type-options':'nosniff'}})}
  if(rota==='ingressos'&&(m==='GET'||m==='PUT'))return await ingressos(req,db,eu);
  if(rota==='agora'&&m==='POST'){const o=JSON.parse((await req.text()).slice(0,1000)),a=Date.now();await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('agora',JSON.stringify({filme:!!o.filme,nome:texto(o.nome,80),pausado:!!o.pausado,turma:Math.max(0,Math.min(99,o.turma|0)),ini:Math.max(a-864e5,Math.min(a,+o.ini||a)),quando:a})).run();return json({ok:true})}
  if(rota==='roleta'&&(m==='GET'||m==='POST'))return await roleta(req,db,eu);
  if(rota==='sair'&&m==='POST'){await db.prepare('DELETE FROM sessoes WHERE hash=?').bind(await resumo(cookie(req,'__Host-gato'))).run();return json({ok:true},200,{'set-cookie':poe('__Host-gato','',0)})}
  if(rota==='conta'&&m==='DELETE'){await db.batch(['ingressos','sessoes'].map(t=>db.prepare(`DELETE FROM ${t} WHERE pessoa=?`).bind(eu.id)).concat(db.prepare('DELETE FROM pessoas WHERE id=?').bind(eu.id)));return json({ok:true},200,{'set-cookie':poe('__Host-gato','',0)})}
  return json({erro:'nao existe'},404)
 }catch(e){console.log('erro',rota,e.message);return rota==='volta'?vai(SITE+'/?login=erro'):json({erro:'falhou'},500)}}
