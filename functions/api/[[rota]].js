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
 return await db.prepare('SELECT p.id,p.nome,p.foto,p.vista FROM sessoes s JOIN pessoas p ON p.id=s.pessoa WHERE s.hash=? AND s.expira>?').bind(await resumo(t),Date.now()).first()}

// Deixa passar so o que um ingresso tem, no formato certo
const TEM=/^[a-z]{2,12}$/;
export function limpa(t){if(!t||typeof t!=='object')return null;const id=texto(t.id,24);if(!/^[\w]{3,24}$/.test(id))return null;
 const p=x=>({n:texto(x?.n,12)||'Sem nome',b:Math.min(99,Math.abs(x?.b|0)),c:Math.min(99,Math.abs(x?.c|0))}),n=(v,m)=>Math.max(0,Math.min(m,Math.round((+v||0)*100)/100));
 return {id,titulo:texto(t.titulo,80)||'Cinema',data:/^\d\d\/\d\d\/\d{4}$/.test(t.data)?t.data:'',hora:/^\d\dh\d\d$/.test(t.hora)?t.hora:'',lugar:t.lugar==='Cabine'?'Cabine':Math.max(1,Math.min(999,t.lugar|0)),turma:Math.max(1,Math.min(99,t.turma|0)),gente:(Array.isArray(t.gente)?t.gente:[]).slice(0,10).map(p),tema:TEM.test(t.tema)?t.tema:'padrao',carimbos:(Array.isArray(t.carimbos)?t.carimbos:[t.carimbo,t.carimbo2]).filter(c=>typeof c==='string'&&TEM.test(c)).slice(0,6),nota:n(t.nota,5),media:n(t.media,5),txt:texto(t.txt,140),ouro:/^[0-9a-f]{24}$/.test(t.ouro)?t.ouro:'',usado:texto(t.usado,40),min:Math.max(0,Math.min(900,Math.round(+t.min)||0)),num:Math.max(1,Math.min(9999,t.num|0)),p:p(t.p)}}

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
 if(await db.prepare('SELECT 1 FROM banidos WHERE pessoa=?').bind(eu.id).first()){await solta();return fim('banido')}
 const serv=await conf(db,'servidor');let nome=eu.global_name||eu.username,foto=eu.avatar?`https://cdn.discordapp.com/avatars/${eu.id}/${eu.avatar}.png?size=128`:'';
 const m=await pega(`/users/@me/guilds/${serv}/member`);if(m.status===404){await solta();return fim('fora')}if(!m.ok)return fim('erro');const d=await m.json();nome=d.nick||nome;// com cargo marcado em config.cargo, so entra quem tem ele no servidor. O Discord manda os numeros dos cargos; o dono entra sempre
 const cargo=await conf(db,'cargo');if(cargo&&!chave&&eu.id!==await conf(db,'dono')&&!(Array.isArray(d.roles)&&d.roles.includes(cargo))){await solta();await db.prepare('DELETE FROM sessoes WHERE pessoa=?').bind(eu.id).run();return fim('cargo')}
 if(d.avatar)foto=`https://cdn.discordapp.com/guilds/${serv}/users/${eu.id}/avatars/${d.avatar}.png?size=128`;
 // primeira vez do dono: tem que ter a chave e ser dono do servidor no Discord
 if(chave){const l=await(await pega('/users/@me/guilds')).json(),meu=Array.isArray(l)&&l.find(g=>g.id===serv&&g.owner);if(!meu||await resumo(chave)!==await conf(db,'chave'))return fim('dono');await db.batch([db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('dono',eu.id),db.prepare('DELETE FROM config WHERE chave=?').bind('chave')])}
 await solta();const t=sorte(32),a=Date.now();
 await db.batch([db.prepare('INSERT INTO pessoas VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,foto=excluded.foto,vista=excluded.vista').bind(eu.id,texto(nome,32)||'Sem nome',foto,a,a),db.prepare('DELETE FROM sessoes WHERE expira<?').bind(a),db.prepare('INSERT INTO sessoes VALUES (?,?,?)').bind(await resumo(t),eu.id,a+(cargo?7*864e5:MES))]);
 return vai(SITE+(para==='cabine'?'/cabine':'/?login=ok'),some,poe('__Host-gato',t,(cargo?7*864e5:MES)/1000))}

async function ingressos(req,db,eu){
 if(req.method==='GET'){const {results}=await db.prepare('SELECT cod,dados FROM ingressos WHERE pessoa=? ORDER BY mudou LIMIT 300').bind(eu.id).all();const {results:ti}=await db.prepare('SELECT sessao FROM tirados WHERE pessoa=? LIMIT 500').bind(eu.id).all();return json([...results.map(r=>({...JSON.parse(r.dados),cod:r.cod})),...ti.map(x=>({id:x.sessao,tirado:1}))])}
 const b=await req.text();if(b.length>200000)return json({erro:'grande'},413);let l;try{l=JSON.parse(b)}catch{return json({erro:'json'},400)}
 l=(Array.isArray(l)?l:[]).slice(0,200).map(limpa).filter(Boolean);if(eu.id!==await conf(db,'dono'))for(const t of l)if(t.p)t.p.c%=8;const {results:fora}=await db.prepare('SELECT sessao FROM tirados WHERE pessoa=?').bind(eu.id).all(),nao=new Set(fora.map(x=>x.sessao));l=l.filter(x=>!nao.has(x.id));const {results:cd}=await db.prepare('SELECT sessao,k FROM carimbados WHERE pessoa=?').bind(eu.id).all();for(const t of l){const e=cd.filter(x=>x.sessao===t.id).map(x=>x.k);if(e.length)t.carimbos=[...new Set([...(t.carimbos||[]),...e])].slice(0,6)}const a=Date.now(),q=[];
 const tem=(await db.prepare('SELECT count(*) n FROM ingressos WHERE pessoa=?').bind(eu.id).first()).n;if(tem>1000)return json({erro:'cheio'},409);
 for(const t of l)q.push(db.prepare('INSERT INTO ingressos VALUES (?,?,?,?,?) ON CONFLICT(pessoa,sessao) DO UPDATE SET dados=excluded.dados,mudou=excluded.mudou WHERE json_extract(excluded.dados,\'$.turma\')>=json_extract(ingressos.dados,\'$.turma\')').bind([...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join(''),eu.id,t.id,JSON.stringify(t),a));
 for(let i=0;i<q.length;i+=50)await db.batch(q.slice(i,i+50));return ingressos(new Request(req.url),db,eu)}

// Roletas: listas e sorteios do servidor inteiro. O dono faz tudo; os outros so o que ele liberou (-1 = sem limite, 0 = nao pode)
const MAXR=20,MAXI=2000,FATIAS=24,FICHA=20,FICHAS=3,igual=(a,b)=>a.toLowerCase()===b.toLowerCase();
const sorteia=n=>{const lim=Math.floor(2**32/n)*n;let r;do r=crypto.getRandomValues(new Uint32Array(1))[0];while(r>=lim);return r%n};
async function roletas(req,db,eu){const dono=eu.id===await conf(db,'dono');
 const estado=async(erro='',sabe='')=>{const [a,b,c]=await db.batch([db.prepare('SELECT id,nome,temp,dados FROM roletas ORDER BY temp DESC,criada'),db.prepare('SELECT gira,poe FROM passes WHERE pessoa=?').bind(eu.id),db.prepare('SELECT p.id,p.nome,coalesce(s.gira,0) gira,coalesce(s.poe,0) poe,coalesce(s.cabine,0) cabine FROM pessoas p LEFT JOIN passes s ON s.pessoa=p.id WHERE p.id<>? ORDER BY p.nome LIMIT 200').bind(dono?eu.id:'')]);
  const meu=b.results[0]||{gira:0,poe:0},d={rol:a.results.map(r=>{const x=JSON.parse(r.dados),f=x.fichas||{};delete x.fichas;return {id:r.id,nome:r.nome,temp:!!r.temp,...x,fichas:Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v.length])),minha:Object.keys(f).find(k=>f[k].includes(eu.id))||''}}),eu:dono?{dono,gira:-1,poe:-1}:{dono,...meu}};if(dono){d.gente=c.results;try{d.saiu=JSON.parse(await conf(db,'saiu'))}catch{d.saiu=[]}}
  let rp;try{rp=JSON.parse(await conf(db,'rapida'))}catch{}if(rp){if(Date.now()-rp.quando<16000)d.rapida=rp;else await db.prepare('DELETE FROM config WHERE chave=?').bind('rapida').run()}
  const v=(await resumo(JSON.stringify(d))).slice(0,16);if(v===sabe&&!erro)return json({mesmo:true,v});if(d.rapida)d.rapida.ha=Date.now()-d.rapida.quando;for(const r of d.rol)if(r.giro)r.giro.ha=Date.now()-r.giro.quando;return json({...d,v,erro})};
 if(req.method==='GET')return estado('',new URL(req.url).searchParams.get('v'));
 const t=await req.text();if(t.length>400000)return estado('grande');const o=JSON.parse(t),nome=texto(o.nome,60).replace(/\s+/g,' '),filmes=l=>{const v=new Set();return (Array.isArray(l)?l:[]).slice(0,MAXI*2).map(x=>texto(x,60).replace(/\s+/g,' ')).filter(x=>x&&!v.has(x.toLowerCase())&&v.add(x.toLowerCase()))};
 if(!dono&&!['gira','poe','ficha'].includes(o.op))return estado('permissao');
 // temporaria: gira uma vez para todos e some, sem entrar em lista nenhuma
 if(o.op==='rapida'){const l=filmes(o.itens).slice(0,200),n=l.length;if(n<2)return estado('poucos');let ja;try{ja=JSON.parse(await conf(db,'rapida'))}catch{}if(ja&&Date.now()-ja.quando<10200)return estado('girando');const g=sorteia(n);let f=l;if(n>FATIAS){const s=new Set([g]);while(s.size<FATIAS)s.add(sorteia(n));f=[...s].sort((a,b)=>a-b).map(i=>l[i])}await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('rapida',JSON.stringify({id:Date.now().toString(36)+sorte(4),nome:nome.slice(0,30),ganhou:l[g],itens:f,por:eu.nome.slice(0,20),quando:Date.now()})).run();return estado()}
 if(o.op==='passe'){const n=v=>Math.max(-1,Math.min(99,Math.trunc(+v)||0));await db.prepare('INSERT INTO passes (pessoa,gira,poe,cabine) SELECT id,?,?,? FROM pessoas WHERE id=? ON CONFLICT(pessoa) DO UPDATE SET gira=excluded.gira,poe=excluded.poe,cabine=excluded.cabine').bind(n(o.gira),n(o.poe),o.cabine?1:0,texto(o.pessoa,24)).run();return estado()}
 if(o.op==='nova'){if(!nome)return estado('nome');const r=await db.prepare('INSERT INTO roletas SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM roletas)<?').bind(sorte(5),nome.slice(0,30),o.temp?1:0,JSON.stringify({itens:filmes(o.poe).slice(0,MAXI),giro:null}),Date.now(),MAXR).run();return estado(r.meta.changes?'':'muitas')}
 const id=texto(o.id,24);
 if(o.op==='apaga'){const r=await db.prepare('DELETE FROM roletas WHERE id=? AND (SELECT count(*) FROM roletas)>1').bind(id).run();return estado(r.meta.changes?'':'ultima')}
 // guarda o que ja saiu, para o carimbo Obra da roleta (a temporaria some depois)
 const anota=async n=>{let l=[];try{l=JSON.parse(await conf(db,'saiu'))}catch{}const a=Date.now();l=[...l.filter(x=>x.n!==n&&a-x.q<60*864e5),{n,q:a}].slice(-40);await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('saiu',JSON.stringify(l)).run()};
 // so grava se ninguem mexeu no meio; se mexeu, le de novo e refaz
 for(let k=0;k<6;k++){const r=await db.prepare('SELECT nome,dados FROM roletas WHERE id=?').bind(id).first();if(!r)return estado('sumiu');const d=JSON.parse(r.dados);let nm=r.nome,gasta='',volta=[];d.fichas=d.fichas||{};
  if(d.giro&&Date.now()-d.giro.quando<10200)return estado('girando');
  if(o.op==='poe'){if(!nome)return estado('nome');if(d.itens.some(x=>igual(x,nome)))return estado('repetido');if(d.itens.length>=MAXI)return estado('cheia');d.itens.push(nome);gasta='poe'}
  else if(o.op==='tira'){d.itens=d.itens.filter(x=>x!==nome);if(!d.itens.some(x=>igual(x,nome))){volta=d.fichas[nome.toLowerCase()]||[];delete d.fichas[nome.toLowerCase()]}}
  // ficha: pontos deixam um titulo com mais chance no proximo giro. Uma por pessoa em cada roleta, ate 3 por titulo
  else if(o.op==='ficha'){const k=d.itens.find(x=>igual(x,nome));if(!k)return estado('sumiu');if(Object.values(d.fichas).some(l=>l.includes(eu.id)))return estado('jaficha');const l=d.fichas[k.toLowerCase()]||[];if(l.length>=FICHAS)return estado('fichas');d.fichas[k.toLowerCase()]=[...l,eu.id];gasta='ficha'}
  else if(o.op==='lista'){const sai=new Set(filmes(o.tira).map(x=>x.toLowerCase()));d.itens=d.itens.filter(x=>!sai.has(x.toLowerCase()));const ja=new Set(d.itens.map(x=>x.toLowerCase()));for(const x of filmes(o.poe))if(!ja.has(x.toLowerCase()))d.itens.push(x);if(d.itens.length>MAXI)return estado('cheia');if(nome)nm=nome.slice(0,30)}
  else if(o.op==='gira'){const n=d.itens.length;if(n<2)return estado('poucos');const pe=d.itens.map(x=>1+(d.fichas[x.toLowerCase()]||[]).length);let s0=sorteia(pe.reduce((a,b)=>a+b,0)),g=0;while(s0>=pe[g]){s0-=pe[g];g++}const ganhou=d.itens[g],nf=Object.values(d.fichas).flat().length;d.fichas={};let fatia=d.itens;
   // todos concorrem; a roda so desenha 24, sempre com o sorteado no meio deles
   if(n>FATIAS){const s=new Set([g]);while(s.size<FATIAS)s.add(sorteia(n));fatia=[...s].sort((a,b)=>a-b).map(i=>d.itens[i])}
   d.giro={id:Date.now().toString(36)+sorte(4),ganhou,itens:fatia,de:n,fichas:nf,por:eu.nome.slice(0,20),quando:Date.now()};gasta='gira'}
  else return estado();
  const novo=JSON.stringify(d);
  if(gasta==='ficha'){await carteira(db,eu.id,true);const [q]=await db.batch([db.prepare('UPDATE roletas SET dados=? WHERE id=? AND dados=? AND coalesce((SELECT saldo FROM pontos WHERE pessoa=?),0)>=?').bind(novo,id,r.dados,eu.id,FICHA),db.prepare('UPDATE pontos SET saldo=saldo-? WHERE pessoa=? AND saldo>=? AND EXISTS(SELECT 1 FROM roletas WHERE id=? AND dados=?)').bind(FICHA,eu.id,FICHA,id,novo)]);if(q.meta.changes)return estado();const p=await db.prepare('SELECT saldo FROM pontos WHERE pessoa=?').bind(eu.id).first();if((p?.saldo||0)<FICHA)return estado('pontos');continue}
  if(dono||!gasta){const q=await db.prepare('UPDATE roletas SET nome=?,dados=? WHERE id=? AND dados=?').bind(nm,novo,id,r.dados).run();if(q.meta.changes){if(volta.length)await db.batch(volta.map(v=>db.prepare('UPDATE pontos SET saldo=saldo+? WHERE pessoa=?').bind(FICHA,v)));if(gasta==='gira')await anota(d.giro.ganhou);return estado()}continue}
  const c=gasta==='gira'?'gira':'poe',[q]=await db.batch([db.prepare(`UPDATE roletas SET dados=? WHERE id=? AND dados=? AND coalesce((SELECT ${c} FROM passes WHERE pessoa=?),0)<>0`).bind(novo,id,r.dados,eu.id),db.prepare(`UPDATE passes SET ${c}=${c}-1 WHERE pessoa=? AND ${c}>0 AND EXISTS(SELECT 1 FROM roletas WHERE id=? AND dados=?)`).bind(eu.id,id,novo)]);
  if(q.meta.changes){if(gasta==='gira')await anota(d.giro.ganhou);return estado()}const p=await db.prepare(`SELECT ${c} n FROM passes WHERE pessoa=?`).bind(eu.id).first();if(!p?.n)return estado('permissao')}
 return estado('ocupada')}

// Perfil: so para quem esta logado. O id do Discord nunca sai daqui, vai um codigo no lugar
const codP=async id=>(await resumo('perfil-'+id)).slice(0,16),emMin=d=>{const m=String(d||'').match(/^(?:(\d+)\s*h)?\s*(\d+)?/);return m?(+m[1]||0)*60+(+m[2]||0):0};
// Foto do perfil: ja chega pequena da pagina. So quem esta logado ve
const urlCara=(cod,q)=>q?'/api/cara/'+cod+'?'+q.toString(36):'';
async function perfil(db,eu,c){const {results:ps}=await db.prepare('SELECT p.id,p.nome,b.b,b.c,k.quando cara FROM pessoas p LEFT JOIN bonecos b ON b.pessoa=p.id LEFT JOIN caras k ON k.pessoa=p.id ORDER BY p.nome LIMIT 300').all(),cara=p=>{const n=[...p.nome].reduce((a,x)=>a+x.charCodeAt(0),0);return {b:p.b??n%12,c:p.c??n%8}},todos=await Promise.all(ps.map(async p=>({...p,cod:await codP(p.id)}))),a=c?todos.find(p=>p.cod===c):todos.find(p=>p.id===eu.id);if(!a)return json({erro:'nao achei'},404);
 const [i,g]=await db.batch([db.prepare('SELECT dados FROM ingressos WHERE pessoa=? ORDER BY mudou LIMIT 1000').bind(a.id),db.prepare("SELECT titulo,quando,dura FROM agenda WHERE dura<>'' AND quando IS NOT NULL")]),dia=q=>new Date(q-108e5).toISOString().slice(0,10).split('-').reverse().join('/');
 const l=i.results.map(r=>{const t=JSON.parse(r.dados),s=t.min?0:g.results.find(s=>dia(s.quando)===t.data&&t.titulo.toLowerCase().startsWith(s.titulo.toLowerCase()));return {titulo:t.titulo,data:t.data,hora:t.hora,nota:t.nota,tema:t.tema,carimbos:t.carimbos,lugar:t.lugar,turma:t.turma,num:t.num,media:t.media,gente:t.gente,ouro:t.ouro?'1':'',usado:t.usado?'1':'',min:t.min||(s?emMin(s.dura):0),p:{n:t.p.n,b:t.p.b,c:t.p.c}}});
 const ti=await titulosDe(db,a.id,a.id===await conf(db,'dono'));return json({id:a.cod,nome:a.nome,titulo:ti.titulo,...(a.id===eu.id?{titulos:ti.titulos}:{}),boneco:cara(a),foto:urlCara(a.cod,a.cara),...(a.id===eu.id?{temFoto:!!eu.foto}:{}),eu:a.id===eu.id,...(a.id===eu.id?{pontos:(await carteira(db,eu.id)).saldo}:{}),ingressos:l,turma:todos.map(p=>({id:p.cod,nome:p.nome,...cara(p),foto:urlCara(p.cod,p.cara),eu:p.id===eu.id}))})}

// Ingressos de todo mundo: so o dono ve, tira e da
async function gerencia(req,db,eu){if(eu.id!==await conf(db,'dono'))return json({erro:'permissao'},403);
 const lista=async(erro='')=>{const [a,b]=await db.batch([db.prepare('SELECT p.id,p.nome,b.b,b.c FROM pessoas p LEFT JOIN bonecos b ON b.pessoa=p.id ORDER BY p.nome LIMIT 300'),db.prepare('SELECT pessoa,sessao,dados FROM ingressos ORDER BY mudou LIMIT 5000')]),cods=new Map(await Promise.all(a.results.map(async p=>[p.id,await codP(p.id)]))),m=new Map();
  for(const r of b.results){const d=JSON.parse(r.dados);let x=m.get(r.sessao);if(!x)m.set(r.sessao,x={id:r.sessao,titulo:d.titulo,data:d.data,hora:d.hora,min:0,quem:[]});x.min=Math.max(x.min,d.min||0);x.quem.push({p:cods.get(r.pessoa),nota:d.nota||0,ouro:!!d.ouro,c:Array.isArray(d.carimbos)?d.carimbos:[]})}
  const k=x=>x.data.split('/').reverse().join('')+x.hora;return json({pessoas:a.results.map(p=>({id:cods.get(p.id),nome:p.nome})),sessoes:[...m.values()].sort((x,y)=>k(x)<k(y)?1:-1),erro})};
 if(req.method==='GET')return lista();const o=JSON.parse((await req.text()).slice(0,300)),ses=texto(o.sessao,24),a=Date.now();
 if(o.op==='todos'){await db.batch([db.prepare('INSERT OR REPLACE INTO tirados SELECT pessoa,sessao,? FROM ingressos WHERE sessao=?').bind(a,ses),db.prepare('DELETE FROM ingressos WHERE sessao=?').bind(ses),db.prepare('DELETE FROM carimbados WHERE sessao=?').bind(ses)]);return lista()}
 if(o.op==='carimba'){const k=String(o.k||'');if(!TEM.test(k))return lista('sumiu');const {results:rs}=await db.prepare('SELECT pessoa,dados FROM ingressos WHERE sessao=? LIMIT 100').bind(ses).all(),q=[];for(const r of rs){if(o.pessoa!=='*'&&await codP(r.pessoa)!==texto(o.pessoa,20))continue;const d=JSON.parse(r.dados),c=[...new Set([...(Array.isArray(d.carimbos)?d.carimbos:[]),k])].slice(0,6);d.carimbos=c;q.push(db.prepare('UPDATE ingressos SET dados=?,mudou=? WHERE pessoa=? AND sessao=?').bind(JSON.stringify(d),a,r.pessoa,ses),db.prepare('INSERT OR IGNORE INTO carimbados VALUES (?,?,?,?)').bind(r.pessoa,ses,k,a))}if(!q.length)return lista('sumiu');await db.batch(q);return lista()}
 const {results:ps}=await db.prepare('SELECT p.id,p.nome,b.b,b.c FROM pessoas p LEFT JOIN bonecos b ON b.pessoa=p.id').all();let p;for(const x of ps)if(await codP(x.id)===texto(o.pessoa,20)){p=x;break}if(!p)return lista('sumiu');
 if(o.op==='tira'){await db.batch([db.prepare('INSERT OR REPLACE INTO tirados VALUES (?,?,?)').bind(p.id,ses,a),db.prepare('DELETE FROM ingressos WHERE sessao=? AND pessoa=?').bind(ses,p.id),db.prepare('DELETE FROM carimbados WHERE sessao=? AND pessoa=?').bind(ses,p.id)]);return lista()}
 if(o.op==='da'){const r=await db.prepare('SELECT dados FROM ingressos WHERE sessao=? ORDER BY mudou LIMIT 1').bind(ses).first();if(!r)return lista('sumiu');const d=JSON.parse(r.dados),n=(await db.prepare('SELECT count(*) n FROM ingressos WHERE pessoa=?').bind(p.id).first()).n,s=[...p.nome].reduce((x,c)=>x+c.charCodeAt(0),0);
  // leva a sessao, mas nao a nota, o comentario nem o dourado de quem ja tinha
  const novo=limpa({...d,lugar:Math.max(2,d.turma||2),nota:0,txt:'',ouro:'',usado:'',carimbos:[],num:n+1,p:{n:p.nome.slice(0,12),b:p.b??s%12,c:p.c??s%8}});
  await db.batch([db.prepare('DELETE FROM tirados WHERE pessoa=? AND sessao=?').bind(p.id,ses),db.prepare('INSERT OR IGNORE INTO ingressos VALUES (?,?,?,?,?)').bind([...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join(''),p.id,ses,JSON.stringify(novo),a)]);return lista()}
 return lista()}

// Membros: so o dono. Banir apaga os logins, tira as permissoes e troca o codigo da sala
const novaSala=db=>db.batch([db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('sala',sorte(10)),db.prepare('DELETE FROM config WHERE chave=?').bind('trocar')]);
const ocupada=async db=>{for(const [k,t] of [['agora',100000],['cabine',130000],['cabine60',130000]]){let g;try{g=JSON.parse(await conf(db,k))}catch{}if(g&&(k!=='agora'||g.filme)&&Date.now()-g.quando<t)return true}return false};
async function membros(req,db,eu){if(eu.id!==await conf(db,'dono'))return json({erro:'permissao'},403);
 const lista=async(erro='')=>{const [a,b]=await db.batch([db.prepare('SELECT p.id,p.nome,p.vista,b.b,b.c,coalesce(s.cabine,0) cabine,(SELECT count(*) FROM ingressos i WHERE i.pessoa=p.id) sessoes,(SELECT count(*) FROM sessoes x WHERE x.pessoa=p.id AND x.expira>?) ligado FROM pessoas p LEFT JOIN bonecos b ON b.pessoa=p.id LEFT JOIN passes s ON s.pessoa=p.id WHERE p.id NOT IN (SELECT pessoa FROM banidos) ORDER BY p.vista DESC LIMIT 300').bind(Date.now()),db.prepare('SELECT b.pessoa id,b.nome,b.quando,k.b,k.c FROM banidos b LEFT JOIN bonecos k ON k.pessoa=b.pessoa ORDER BY b.quando DESC LIMIT 300')]),f=async p=>{const s=[...p.nome].reduce((x,c)=>x+c.charCodeAt(0),0);return {...p,id:await codP(p.id),b:p.b??s%12,c:p.c??s%8,...(p.id===eu.id?{eu:1}:{})}};return json({lista:await Promise.all(a.results.map(f)),banidos:await Promise.all(b.results.map(f)),erro})};
 if(req.method==='GET')return lista();const o=JSON.parse((await req.text()).slice(0,300)),c=texto(o.id,20),{results:todos}=await db.prepare('SELECT id,nome FROM pessoas UNION SELECT pessoa,nome FROM banidos').all();let p;for(const x of todos)if(await codP(x.id)===c){p=x;break}if(!p)return lista('sumiu');if(p.id===eu.id)return lista('dono');
 if(o.op==='volta')await db.prepare('DELETE FROM banidos WHERE pessoa=?').bind(p.id).run();
 if(o.op==='desloga')await db.prepare('DELETE FROM sessoes WHERE pessoa=?').bind(p.id).run();
 if(o.op==='bane'){await db.batch([db.prepare('INSERT OR REPLACE INTO banidos VALUES (?,?,?)').bind(p.id,p.nome,Date.now()),...['sessoes','passes','vou'].map(t=>db.prepare(`DELETE FROM ${t} WHERE pessoa=?`).bind(p.id))]);
  // com a cabine aberta a sala nao pode mudar no meio: fica marcado para a proxima vez
  if(await ocupada(db))await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('trocar','1').run();else await novaSala(db)}
 return lista()}

// Pontos: 1 por minuto com filme passando, contado aqui. So gasta quando a cabine poe a jogada na tela
const JOGOS={aplausos:5,shh:5,tomate:10,flores:10,pipoca:15,confete:20,gato:30};
async function carteira(db,id,abre){const ve=()=>db.prepare('SELECT saldo,total FROM pontos WHERE pessoa=?').bind(id).first();let r=await ve();if(r)return r;
 // so abre de vez no primeiro uso, para dar tempo de os ingressos subirem
 // quem ja tinha sessao comeca com os minutos dela, pela duracao da agenda
 const [i,g]=await db.batch([db.prepare('SELECT dados FROM ingressos WHERE pessoa=? LIMIT 1000').bind(id),db.prepare("SELECT titulo,quando,dura FROM agenda WHERE dura<>'' AND quando<?").bind(Date.now())]),l=i.results.map(x=>JSON.parse(x.dados)),dia=q=>new Date(q-108e5).toISOString().slice(0,10).split('-').reverse().join('/');
 const n=g.results.filter(s=>l.some(t=>t.data===dia(s.quando)&&t.titulo.toLowerCase().startsWith(s.titulo.toLowerCase()))).reduce((a,s)=>a+emMin(s.dura),0);if(!abre)return {saldo:n,total:n};await db.prepare('INSERT OR IGNORE INTO pontos VALUES (?,?,?,0)').bind(id,n,n).run();return await ve()}
async function pontos(req,db,eu){const c=await carteira(db,eu.id,req.method==='POST');const a=Date.now(),fim=async(erro='',x={})=>json({...await carteira(db,eu.id),erro,...x});if(req.method==='GET')return json(c);
 const o=JSON.parse((await req.text()).slice(0,300));
 if(o.op==='vale'){if(!await pode(db,eu))return json({erro:'permissao'},403);const cod=texto(o.cod,40),m=sorte(8);
  const [r]=await db.batch([db.prepare("UPDATE jogadas SET usada=?1,marca=?2 WHERE cod=?3 AND usada=0 AND quando>?1-35000 AND preco<=(SELECT saldo FROM pontos WHERE pessoa=jogadas.pessoa) AND NOT EXISTS(SELECT 1 FROM jogadas j WHERE j.usada>?1-5000) AND NOT EXISTS(SELECT 1 FROM jogadas k WHERE k.pessoa=jogadas.pessoa AND k.usada>?1-19000)").bind(a,m,cod),db.prepare('UPDATE pontos SET saldo=saldo-(SELECT preco FROM jogadas WHERE marca=?1) WHERE pessoa=(SELECT pessoa FROM jogadas WHERE marca=?1)').bind(m)]);
  if(!r.meta.changes)return json({ok:false,erro:'calma'});return json({ok:true,tipo:(await db.prepare('SELECT tipo FROM jogadas WHERE cod=?').bind(cod).first()).tipo})}
 let g;try{g=JSON.parse(await conf(db,'agora'))}catch{}if(!g?.filme||a-g.quando>100000)return fim('parado');
 if(o.op==='minuto'){if(!g.pausado)await db.prepare('UPDATE pontos SET saldo=saldo+1,total=total+1,ultimo=?1 WHERE pessoa=?2 AND ultimo<=?1-58000').bind(a,eu.id).run();return fim()}
 if(o.op==='pede'){const tipo=texto(o.tipo,12);if(!Object.hasOwn(JOGOS,tipo))return fim('tipo');if(!g.jg)return fim('desligado');if(c.saldo<JOGOS[tipo])return fim('pontos');
  if(await db.prepare('SELECT 1 FROM jogadas WHERE pessoa=? AND usada>?').bind(eu.id,a-19000).first())return fim('calma');const cod=sorte(16);
  await db.batch([db.prepare('DELETE FROM jogadas WHERE (pessoa=? AND usada=0) OR (usada=0 AND quando<?)').bind(eu.id,a-864e5),db.prepare('INSERT INTO jogadas (cod,pessoa,tipo,preco,quando) VALUES (?,?,?,?,?)').bind(cod,eu.id,tipo,JOGOS[tipo],a)]);return fim('',{cod})}
 return fim('op')}

// Titulos: [chave, nome, como ganha, quantos precisa, conta]. s = sessoes, c = carimbos, j = jogadas
const TITULOS=[['zero','Ainda não sentou no sofá','Para quem está chegando',0,x=>0],['s1','Novo no sofá','Vê 1 sessão até o fim',1,x=>x.s],['s3','Já conhece a pipoca','Vê 3 sessões',3,x=>x.s],['s10','Cliente da casa','Vê 10 sessões',10,x=>x.s],['s25','Já tem lugar marcado','Vê 25 sessões',25,x=>x.s],['s50','Mora no sofá','Vê 50 sessões',50,x=>x.s],
 ...[['dormiu','Dorminhoco oficial',3,'Dormiu no filme'],['atrasado','Chega nos créditos',3,'Chegou atrasado'],['falou','Comentarista de sofá',3,'Comentarista'],['detetive','Detetive de poltrona',3,'Detetive'],['comida','Guardião da pipoca',5,'Foi pegar comida'],['choro','Coração mole',3,'Chororô'],['spoiler','Perigo ambulante',2,'Boca aberta'],['vilao','Time do vilão',2,'Advogado do vilão'],['susto','Não grita, por favor',3,'Sessão de terror'],['madrugada','Coruja do cinema',3,'Madrugada'],['final','Viu até o final',1,'Final de temporada'],['bruxo','Bruxo formado',1,'Harry Potter completo'],['arrakis','Andou em Arrakis',1,'Duna completo'],['winden','Viajante do tempo',1,'Dark completo'],['jornada','Companheiro de jornada',1,'Frieren completo'],['tarot','Membro do Clube do Tarô',1,'Lorde dos Mistérios completo'],['dourada','Dedo de ouro',2,'Escolha dourada'],['pontual','Relógio suíço',5,'Pontual'],['cedo','Chega antes do trailer',3,'Chegou cedo'],['pioneiro','Abre a sala',3,'Primeiro a chegar'],['animado','Alma da festa',5,'Animador da plateia'],['convidou','Chama a galera',2,'Trouxe alguém'],['confirmou','Palavra de honra',5,'Confirmou e veio'],['parceiro','Inseparável',2,'Dupla dinâmica'],['serie','Fã de carteirinha',3,'Maratonista da série'],['voltou','Filho pródigo',1,'Voltou pra casa'],['colado','Raiz no sofá',5,'Colado no sofá'],['quieto','Ninja do sofá',3,'Quietinho'],['banheiro','Bexiga de cristal',3,'Pausa pro banheiro'],['contra','Crítico do contra',3,'Do contra'],['primnota','Rapidinho na nota',5,'Primeira nota'],['girou','Mão santa',3,'Mão da roleta'],['camisa','Cosplayer',3,'Vestiu a camisa'],['cativo','Dono da poltrona',2,'Lugar cativo'],['troca','Nômade do sofá',1,'Troca-troca'],['piada','Palhaço da turma',3,'Piada da noite'],['sequencia','Viciado em cinema',2,'Sequência'],['certeira','Termômetro da turma',5,'Nota certeira'],['tomate','Rei da feira',3,'Rei do tomate'],['escolheu','Curador',3,'Escolheu o filme'],['risada','Gargalhada oficial',3,'Risada da sala']].map(([k,n,q,c])=>['c_'+k,n,'Ganha '+(q>1?q+' vezes ':'')+'o carimbo '+c,q,x=>x.c[k]||0]),
 ['cinefilo','Cinéfilo','Vê 15 títulos diferentes',15,x=>x.t.size],['cineasta','Cineasta','Dá nota em 30 títulos diferentes',30,x=>x.tn.size],
 ['album','Colecionador','Junta 15 carimbos diferentes',15,x=>Object.keys(x.c).length],['notas','Crítico de carteirinha','Dá nota em 10 sessões',10,x=>x.notas],['ouro','Pé-quente','Tira um ingresso dourado',1,x=>x.ouro],
 ['j_tomate','Mira certeira','Joga 10 tomates',10,x=>x.j.tomate||0],['j_pipoca','Faz chover','Faz chover pipoca 5 vezes',5,x=>x.j.pipoca||0],['j_gato','Dono do gato','Solta o gato 3 vezes',3,x=>x.j.gato||0],['j_aplausos','Puxa palmas','Bate palmas 10 vezes',10,x=>x.j.aplausos||0],['j_shh','Fiscal do silêncio','Pede silêncio 10 vezes',10,x=>x.j.shh||0]];
async function titulosDe(db,id,dono){const [i,g,e]=await db.batch([db.prepare('SELECT dados FROM ingressos WHERE pessoa=? LIMIT 1000').bind(id),db.prepare('SELECT tipo,count(*) n FROM jogadas WHERE pessoa=? AND usada>0 GROUP BY tipo').bind(id),db.prepare('SELECT k FROM titulos WHERE pessoa=?').bind(id)]),x={s:i.results.length,c:{},j:Object.fromEntries(g.results.map(r=>[r.tipo,r.n])),notas:0,ouro:0,t:new Set(),tn:new Set()};
 for(const r of i.results){const t=JSON.parse(r.dados),nm=String(t.titulo||'').toLowerCase().split(/,\s*(?:t\d|eps?\.)/)[0].trim();x.t.add(nm);if(t.nota){x.notas++;x.tn.add(nm)}if(t.ouro)x.ouro++;for(const k of new Set(t.carimbos||[]))x.c[k]=(x.c[k]||0)+1}
 const l=TITULOS.map(([k,nome,como,de,f])=>{const n=f(x);return {k,nome,como,de,n,tem:n>=de}});if(dono)l.unshift({k:'dono',nome:'Dono do cinema',como:'Só você tem este',de:1,n:1,tem:true});
 const usa=l.find(t=>t.tem&&t.k===e.results[0]?.k)||l.filter(t=>t.tem&&/^(zero|s\d+)$/.test(t.k)).at(-1);return {titulo:usa.nome,titulos:l,sessoes:x.s}}

// Agenda: todo mundo le; quem e do servidor confirma presenca; so o dono edita
const CORES_A=['#F0C56E','#E8A15B','#7FB4E0','#E58A8F','#9CCB9A'];
// Bolao da sessao: antes de comecar, cada um aposta 20 pontos num palpite da nota media (1 a 5, de meio em meio).
// No dia seguinte o pote vai para quem chegou mais perto; sem nota ou sem rival, cada um recebe de volta
const APOSTA=20,ACERTA=12*36e5;
// Cadeira marcada: 30 pontos guardam o seu lugar na fileira do sofa numa sessao (o 1 e da cabine)
const CADEIRA=30;
// Recado no telao: 25 pontos por uma frase curta na contagem antes do filme. So aparece depois que o dono aprova; recusado devolve os pontos
const RECADO=25;
// o que a cabine confere antes de sentar alguem: lugares marcados das sessoes de agora e o que cada um comprou na lojinha
async function visuais(db){const [a,b]=await db.batch([db.prepare('SELECT pessoa,lugar FROM cadeira WHERE quando BETWEEN ? AND ?').bind(Date.now()-8*36e5,Date.now()+8*36e5),db.prepare('SELECT pessoa,group_concat(item) itens FROM loja GROUP BY pessoa LIMIT 2000')]);
 const cad={},loja={};for(const x of a.results)cad[await codP(x.pessoa)]=x.lugar;for(const x of b.results)loja[await codP(x.pessoa)]=x.itens.split(',');return json({cad,loja})}
async function acertaBolao(db){const l=(await db.prepare('SELECT sessao,min(titulo) titulo,min(quando) quando FROM bolao WHERE pago=0 AND quando<? GROUP BY sessao LIMIT 5').bind(Date.now()-ACERTA).all()).results;
 for(const s of l){const [a,m]=await db.batch([db.prepare('SELECT pessoa,palpite,valor FROM bolao WHERE sessao=? AND pago=0').bind(s.sessao),db.prepare("SELECT avg(json_extract(dados,'$.nota')) m,count(*) n FROM ingressos WHERE json_extract(dados,'$.nota')>0 AND json_extract(dados,'$.data')=strftime('%d/%m/%Y',?/1000-10800,'unixepoch') AND lower(json_extract(dados,'$.titulo')) LIKE lower(?)||'%'").bind(s.quando,s.titulo)]);
  const ap=a.results,med=m.results[0]?.n?m.results[0].m:null,pote=ap.reduce((x,y)=>x+y.valor,0);let ganha=new Map();
  if(med===null||ap.length<2)for(const x of ap)ganha.set(x.pessoa,x.valor);else{const d=x=>Math.abs(x.palpite/2-med),min=Math.min(...ap.map(d)),v=ap.filter(x=>d(x)-min<1e-9),cada=Math.floor(pote/v.length);v.forEach((x,i)=>ganha.set(x.pessoa,cada+(i===0?pote-cada*v.length:0)))}
  const vivo='EXISTS(SELECT 1 FROM bolao WHERE sessao=? AND pago=0)';
  await db.batch([...[...ganha].map(([pe,g])=>db.prepare('UPDATE pontos SET saldo=saldo+? WHERE pessoa=? AND '+vivo).bind(g,pe,s.sessao)),...ap.map(x=>db.prepare('UPDATE bolao SET pago=1,ganho=?,media=? WHERE sessao=? AND pessoa=? AND pago=0').bind(ganha.get(x.pessoa)||0,med===null?-1:Math.round(med*100),s.sessao,x.pessoa))])}}

async function agenda(req,db,eu){const dono=!!eu&&eu.id===await conf(db,'dono'),fica=Date.now()-144e5;
 const estado=async(erro='',sabe='')=>{if(eu)await acertaBolao(db);const [a,b,bo,fim,cd,rc]=await db.batch([db.prepare('SELECT id,titulo,info,dura,quando,cor,sinopse,generos,flyer,trailer FROM agenda WHERE (quando IS NULL OR quando>?) AND NOT (quando<? AND EXISTS (SELECT 1 FROM ingressos i WHERE i.mudou>agenda.quando AND json_extract(i.dados,\'$.data\')=strftime(\'%d/%m/%Y\',agenda.quando/1000-10800,\'unixepoch\') AND lower(json_extract(i.dados,\'$.titulo\')) LIKE lower(agenda.titulo)||\'%\')) ORDER BY quando IS NULL,quando,criada LIMIT 60').bind(fica,Date.now()),db.prepare('SELECT v.sessao,v.pessoa,v.b,v.c,coalesce(x.a,0) a,p.nome,k.quando cara FROM vou v JOIN pessoas p ON p.id=v.pessoa LEFT JOIN caras k ON k.pessoa=v.pessoa LEFT JOIN visual x ON x.pessoa=v.pessoa ORDER BY v.quando LIMIT 2000'),db.prepare('SELECT b.sessao,b.pessoa,b.palpite,b.valor,p.nome FROM bolao b JOIN pessoas p ON p.id=b.pessoa WHERE b.pago=0 ORDER BY b.criada LIMIT 1000'),db.prepare('SELECT titulo,palpite,valor,ganho,media,quando FROM bolao WHERE pessoa=? AND pago=1 AND quando>? ORDER BY quando DESC LIMIT 1').bind(eu?.id||'',Date.now()-4*864e5),db.prepare('SELECT c.sessao,c.pessoa,c.lugar,p.nome FROM cadeira c JOIN pessoas p ON p.id=c.pessoa WHERE c.quando>? LIMIT 1000').bind(Date.now()-8*36e5),db.prepare('SELECT r.sessao,r.pessoa,r.txt,r.estado,r.criado,p.nome FROM recado r JOIN pessoas p ON p.id=r.pessoa WHERE r.estado<2 ORDER BY r.criado LIMIT 500')]);
  // progresso das series: as temporadas cadastradas e os nomes das sessoes que ja tiveram ingresso
  const sv=eu?await db.batch([db.prepare('SELECT nome,temp,total FROM series ORDER BY criada LIMIT 60'),db.prepare("SELECT DISTINCT lower(json_extract(dados,'$.titulo')) t FROM ingressos WHERE EXISTS (SELECT 1 FROM series s WHERE lower(json_extract(ingressos.dados,'$.titulo')) LIKE lower(s.nome)||'%') LIMIT 400")]):null;
  const cod=new Map(eu?await Promise.all([...new Set(b.results.map(v=>v.pessoa))].map(async p=>[p,await codP(p)])):[]);
  const d={lista:a.results.map(s=>{const g=eu?b.results.filter(v=>v.sessao===s.id):[];return {...s,vao:g.map(v=>({n:v.nome,b:v.b,c:v.c,a:v.a,p:cod.get(v.pessoa),f:urlCara(cod.get(v.pessoa),v.cara),...(v.pessoa===eu.id?{eu:1}:{})})),eu:!!eu&&g.some(v=>v.pessoa===eu.id),...(eu?{bolao:(l=>({pote:l.reduce((x,y)=>x+y.valor,0),palpites:l.map(x=>({n:x.nome,p:x.palpite/2,...(x.pessoa===eu.id?{eu:1}:{})}))}))(bo.results.filter(x=>x.sessao===s.id)),recados:rc.results.filter(x=>x.sessao===s.id&&(x.estado===1||dono||x.pessoa===eu.id)).map(x=>({n:x.nome,t:x.txt,...(x.estado?{}:{espera:1}),...(dono&&!x.estado?{r:x.pessoa===eu.id?'eu':x.criado.toString(36)+'.'+x.nome.length}:{}),...(x.pessoa===eu.id?{eu:1}:{})})),cadeiras:cd.results.filter(x=>x.sessao===s.id).map(x=>({n:x.nome,l:x.lugar,...(x.pessoa===eu.id?{eu:1}:{})}))}:{})}}),dono,logado:!!eu,...(eu&&fim.results[0]?{bolaoFim:fim.results[0]}:{}),aposta:APOSTA,cadeira:CADEIRA,recado:RECADO,...(eu?{s:(await resumo('s'+await conf(db,'sala'))).slice(0,8),series:sv[0].results,vistos:sv[1].results.map(x=>x.t)}:{})},v=(await resumo(JSON.stringify(d))).slice(0,16);return v===sabe&&!erro?json({mesmo:true,v}):json({...d,v,erro})};
 if(req.method==='GET')return estado('',new URL(req.url).searchParams.get('v'));if(!eu)return json({erro:'entre primeiro'},401);
 const t=await req.text();if(t.length>900000)return estado('grande');const o=JSON.parse(t),id=texto(o.id,24),n=x=>Math.min(99,Math.abs(x|0));
 if(o.op==='vou'){if(!o.vou)await db.prepare('DELETE FROM vou WHERE sessao=? AND pessoa=?').bind(id,eu.id).run();else{const r=await db.prepare('INSERT INTO vou SELECT id,?,?,?,? FROM agenda WHERE id=? AND quando>? ON CONFLICT(sessao,pessoa) DO UPDATE SET b=excluded.b,c=excluded.c').bind(eu.id,n(o.b),dono||n(o.c)>8&&(await temLoja(db,eu)).includes('cor'+n(o.c))?n(o.c):n(o.c)%8,Date.now(),id,fica).run();if(!r.meta.changes)return estado('sumiu')}return estado()}
 if(o.op==='aposta'){const pa=Math.round(Number(o.palpite)*2);if(!(pa>=2&&pa<=10))return estado('palpite');const ag=await db.prepare('SELECT titulo,quando FROM agenda WHERE id=? AND quando>?').bind(id,Date.now()).first();if(!ag)return estado('fechou');
  const ja=await db.prepare('UPDATE bolao SET palpite=? WHERE sessao=? AND pessoa=? AND pago=0').bind(pa,id,eu.id).run();if(ja.meta.changes)return estado();await carteira(db,eu.id,true);
  const [q]=await db.batch([db.prepare('INSERT INTO bolao (sessao,pessoa,palpite,valor,titulo,quando,criada) SELECT ?,?,?,?,?,?,? WHERE coalesce((SELECT saldo FROM pontos WHERE pessoa=?),0)>=? ON CONFLICT DO NOTHING').bind(id,eu.id,pa,APOSTA,ag.titulo,ag.quando,Date.now(),eu.id,APOSTA),db.prepare('UPDATE pontos SET saldo=saldo-? WHERE pessoa=? AND saldo>=? AND changes()>0').bind(APOSTA,eu.id,APOSTA)]);return estado(q.meta.changes?'':'pontos')}
 if(o.op==='cadeira'){const l=o.lugar|0;if(!(l>=2&&l<=12))return estado('lugar');const ag=await db.prepare('SELECT quando FROM agenda WHERE id=? AND quando>?').bind(id,Date.now()).first();if(!ag)return estado('fechou');
  if(await db.prepare('SELECT 1 FROM cadeira WHERE sessao=? AND lugar=? AND pessoa<>?').bind(id,l,eu.id).first())return estado('ocupada');
  // trocar de lugar na mesma sessao nao cobra de novo
  try{const ja=await db.prepare('UPDATE cadeira SET lugar=? WHERE sessao=? AND pessoa=?').bind(l,id,eu.id).run();if(ja.meta.changes)return estado();await carteira(db,eu.id,true);
   const [q]=await db.batch([db.prepare('INSERT INTO cadeira (sessao,pessoa,lugar,quando,valor) SELECT ?,?,?,?,? WHERE coalesce((SELECT saldo FROM pontos WHERE pessoa=?),0)>=? ON CONFLICT DO NOTHING').bind(id,eu.id,l,ag.quando,CADEIRA,eu.id,CADEIRA),db.prepare('UPDATE pontos SET saldo=saldo-? WHERE pessoa=? AND saldo>=? AND changes()>0').bind(CADEIRA,eu.id,CADEIRA)]);return estado(q.meta.changes?'':(await db.prepare('SELECT 1 FROM cadeira WHERE sessao=? AND lugar=?').bind(id,l).first())?'ocupada':'pontos')}catch{return estado('ocupada')}}
 if(o.op==='solta'){const c=await db.prepare('DELETE FROM cadeira WHERE sessao=? AND pessoa=? AND quando>? RETURNING valor').bind(id,eu.id,Date.now()).first();if(c)await db.prepare('UPDATE pontos SET saldo=saldo+? WHERE pessoa=?').bind(c.valor,eu.id).run();return estado()}
 if(o.op==='recado'){const tx=texto(o.txt,60).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').trim();if(tx.length<2)return estado('curto');const ag=await db.prepare('SELECT quando FROM agenda WHERE id=? AND quando>?').bind(id,Date.now()).first();if(!ag)return estado('fechou');
  if(await db.prepare('SELECT 1 FROM recado WHERE sessao=? AND pessoa=? AND estado<2').bind(id,eu.id).first())return estado('jarecado');const pr=dono?0:RECADO;await carteira(db,eu.id,true);
  const [q]=await db.batch([db.prepare('INSERT INTO recado (sessao,pessoa,txt,estado,valor,criado) SELECT ?,?,?,?,?,? WHERE coalesce((SELECT saldo FROM pontos WHERE pessoa=?),0)>=? ON CONFLICT(sessao,pessoa) DO UPDATE SET txt=excluded.txt,estado=excluded.estado,valor=excluded.valor,criado=excluded.criado WHERE recado.estado=2').bind(id,eu.id,tx,dono?1:0,pr,Date.now(),eu.id,pr),db.prepare('UPDATE pontos SET saldo=saldo-? WHERE pessoa=? AND saldo>=? AND changes()>0').bind(pr,eu.id,pr)]);return estado(q.meta.changes?'':'pontos')}
 if(o.op==='aprova'&&dono){const l=(await db.prepare('SELECT pessoa,criado,valor,(SELECT nome FROM pessoas WHERE id=recado.pessoa) nome FROM recado WHERE sessao=? AND estado=0').bind(id).all()).results,x=l.find(x=>x.criado.toString(36)+'.'+x.nome.length===String(o.r));if(!x)return estado('sumiu');
  if(o.ok)await db.prepare('UPDATE recado SET estado=1 WHERE sessao=? AND pessoa=? AND estado=0').bind(id,x.pessoa).run();else{const q=await db.prepare('UPDATE recado SET estado=2 WHERE sessao=? AND pessoa=? AND estado=0').bind(id,x.pessoa).run();if(q.meta.changes&&x.valor)await db.prepare('UPDATE pontos SET saldo=saldo+? WHERE pessoa=?').bind(x.valor,x.pessoa).run()}return estado()}
 if(!dono)return estado('permissao');
 if(o.op==='apaga'){await db.prepare('DELETE FROM agenda WHERE id=?').bind(id).run();return estado()}
 // o flyer chega ja reduzido pela pagina
 if(o.op==='flyer'){const im=String(o.img||'');if(im&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(im))return estado('imagem');if(!await db.prepare('SELECT 1 FROM agenda WHERE id=?').bind(id).first())return estado('sumiu');await db.batch([im?db.prepare('INSERT OR REPLACE INTO flyers VALUES (?,?)').bind(id,im.slice(23)):db.prepare('DELETE FROM flyers WHERE sessao=?').bind(id),db.prepare('UPDATE agenda SET flyer=? WHERE id=?').bind(im?'/api/flyer/'+id+'?'+Date.now().toString(36):'',id)]);return estado()}
 if(o.op==='salva'){const ti=texto(o.titulo,60),q=Number.isFinite(o.quando)?Math.trunc(o.quando):null;if(!ti)return estado('titulo');if(q!==null&&(q<Date.now()-144e5||q>Date.now()+800*864e5))return estado('dia');const yt=String(o.trailer||'').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|^)([A-Za-z0-9_-]{11})(?:$|[?&#/])/),c=[ti,texto(o.info,80),texto(o.dura,12),q,texto(o.sinopse,600),texto(o.generos,80),yt?yt[1]:''];
  if(id){const r=await db.batch([db.prepare('DELETE FROM vou WHERE sessao=? AND (SELECT quando FROM agenda WHERE id=?) IS NOT ?').bind(id,id,q),db.prepare('UPDATE agenda SET titulo=?,info=?,dura=?,quando=?,sinopse=?,generos=?,trailer=? WHERE id=?').bind(...c,id)]);return estado(r[1].meta.changes?'':'sumiu')}
  const k=(await db.prepare('SELECT count(*) n FROM agenda WHERE quando IS NULL OR quando>?').bind(fica).first()).n;if(k>=50)return estado('cheia');await db.prepare('INSERT INTO agenda (id,titulo,info,dura,quando,sinopse,generos,trailer,cor,criada) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(sorte(5),...c,CORES_A[k%CORES_A.length],Date.now()).run();return estado()}
 return estado()}

// Cabine: so o dono e quem ele liberou. Uma por vez; quem esta com ela da sinal de vida
const pode=async(db,eu)=>eu.id===await conf(db,'dono')?'dono':(await db.prepare('SELECT cabine n FROM passes WHERE pessoa=?').bind(eu.id).first())?.n?'projecao':'';
async function cabine(req,db,eu){const p=await pode(db,eu);if(!p)return json({erro:'permissao'},403);const o=JSON.parse((await req.text()).slice(0,500)),id=texto(o.id,40),k=o.s60?'cabine60':'cabine',a=Date.now();if(!id)return json({erro:'id'},400);
 let c;try{c=JSON.parse(await conf(db,k))}catch{}const viva=c&&c.id!==id&&a-c.quando<130000;
 if(o.op==='sai'){if(c?.id===id)await db.prepare('DELETE FROM config WHERE chave=?').bind(k).run();return json({ok:true})}
 if(o.op==='abre'&&!viva&&await conf(db,'trocar')&&!await ocupada(db)){await novaSala(db);return json({ok:false,troca:true})}
 // abrir de novo na mesma conta assume; em cima de outra pessoa, so o dono e pedindo
 if(viva&&(o.op!=='abre'||(c.pessoa!==eu.id&&!(o.assume&&p==='dono'))))return json({ok:false,papel:p,quem:c.pessoa===eu.id?'':c.nome});
 await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind(k,JSON.stringify({id,pessoa:eu.id,nome:eu.nome,quando:a})).run();const {results:fo}=await db.prepare('SELECT pessoa FROM banidos LIMIT 300').all();return json({ok:true,papel:p,fora:await Promise.all(fo.map(x=>codP(x.pessoa)))})}

// Hall da Fama: a foto e propria, diferente do flyer, e fica guardada pelo nome do filme
const codF=async t=>(await resumo('foto-'+t.toLowerCase())).slice(0,20);
async function hall(req,db,eu){
 if(req.method==='POST'){if(eu.id!==await conf(db,'dono'))return json({erro:'permissao'},403);const b=await req.text();if(b.length>700000)return json({erro:'grande'},413);const o=JSON.parse(b),ti=texto(o.titulo,80),im=String(o.img||'');if(!ti||im&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(im))return json({erro:'imagem'});
  const c=await codF(ti);await (im?db.prepare('INSERT OR REPLACE INTO fotos VALUES (?,?,?)').bind(c,im.slice(23),Date.now()):db.prepare('DELETE FROM fotos WHERE cod=?').bind(c)).run();return json({erro:''})}
 const [a,f]=await db.batch([db.prepare("SELECT max(json_extract(dados,'$.titulo')) titulo,max(json_extract(dados,'$.data')) data,avg(json_extract(dados,'$.nota')) m,count(DISTINCT pessoa) n FROM ingressos WHERE json_extract(dados,'$.nota')>0 GROUP BY lower(json_extract(dados,'$.titulo')) ORDER BY count(DISTINCT pessoa)>1 DESC,m DESC,n DESC LIMIT 50"),db.prepare('SELECT cod,quando FROM fotos')]),tem=new Map(f.results.map(x=>[x.cod,x.quando]));
 return json(await Promise.all(a.results.map(async p=>{const c=await codF(p.titulo);return {...p,foto:tem.has(c)?'/api/hall/'+c+'?'+tem.get(c).toString(36):''}})))}

// Historico do grupo: uma linha por sessao que teve ingresso; serie e anime pelo nome cadastrado na colecao
async function historico(db){const [a,b,c]=await db.batch([db.prepare("SELECT sessao,max(json_extract(dados,'$.titulo')) titulo,max(json_extract(dados,'$.data')) data,max(json_extract(dados,'$.hora')) hora,max(json_extract(dados,'$.gente')) gente,avg(CASE WHEN json_extract(dados,'$.nota')>0 THEN json_extract(dados,'$.nota') END) m,count(CASE WHEN json_extract(dados,'$.nota')>0 THEN 1 END) n,min(mudou) q FROM ingressos GROUP BY sessao ORDER BY substr(data,7,4)||substr(data,4,2)||substr(data,1,2) DESC,hora DESC,q DESC LIMIT 300"),db.prepare('SELECT DISTINCT nome FROM series'),db.prepare("SELECT titulo,info,flyer FROM agenda")]);
 const ss=b.results.map(x=>x.nome).sort((x,y)=>y.length-x.length),ag=c.results;
 return json(a.results.map(r=>{const t=String(r.titulo||''),lo=t.toLowerCase(),se=ss.find(n=>lo.startsWith(n.toLowerCase()))||'',k=(se||t).toLowerCase(),x=ag.find(g=>g.titulo.toLowerCase()===k&&/^(s|a)/i.test(g.info)&&g.flyer)||ag.find(g=>g.titulo.toLowerCase()===k&&g.flyer)||ag.find(g=>g.titulo.toLowerCase()===k);let gente=[];try{gente=JSON.parse(r.gente||'[]').map(g=>String(g.n||'')).filter(Boolean).slice(0,30)}catch{}
  return {titulo:t,serie:se,tipo:se?(/^anime/i.test(x?.info||'')?'anime':'serie'):'filme',data:r.data||'',hora:r.hora||'',gente,m:r.m,n:r.n,flyer:x?.flyer||''}}))}

// Lojinha: cores e acessorios do bonequinho, comprados com pontos e guardados para sempre. O dono tem tudo
const LOJA=[['cor9','Dourado',60],['cor10','Prata',60],['cor11','Roxo neon',60],['cor12','Vinho',60],['cor13','Menta',60],['ac1','Cachecol',80],['ac2','Balde de pipoca',100],['ac3','Coroa',150]];
const temLoja=async(db,eu)=>eu.id===await conf(db,'dono')?LOJA.map(x=>x[0]):(await db.prepare('SELECT item FROM loja WHERE pessoa=?').bind(eu.id).all()).results.map(x=>x.item);
async function loja(req,db,eu){const fim=async(erro='')=>json({itens:LOJA.map(([id,nome,preco])=>({id,nome,preco})),meus:await temLoja(db,eu),saldo:(await carteira(db,eu.id)).saldo,erro});
 if(req.method==='GET')return fim();const o=JSON.parse((await req.text()).slice(0,200)),it=LOJA.find(x=>x[0]===texto(o.item,12));if(!it)return fim('item');
 if(o.op==='usa'){const a=it[0].startsWith('ac')?+it[0].slice(2):0;if(!(await temLoja(db,eu)).includes(it[0]))return fim('nao');await db.prepare('INSERT OR REPLACE INTO visual VALUES (?,?)').bind(eu.id,o.tira?0:a).run();return fim()}
 if((await temLoja(db,eu)).includes(it[0]))return fim('ja');await carteira(db,eu.id,true);
 const [q]=await db.batch([db.prepare('INSERT INTO loja (pessoa,item,quando) SELECT ?,?,? WHERE coalesce((SELECT saldo FROM pontos WHERE pessoa=?),0)>=? ON CONFLICT DO NOTHING').bind(eu.id,it[0],Date.now(),eu.id,it[2]),db.prepare('UPDATE pontos SET saldo=saldo-? WHERE pessoa=? AND saldo>=? AND changes()>0').bind(it[2],eu.id,it[2])]);
 return fim(q.meta.changes?'':'pontos')}

// Series com colecao: so o dono cria. Apagar nao mexe nos ingressos de ninguem
async function series(req,db,eu){const lista=async()=>(await db.prepare('SELECT id,nome,temp,total FROM series ORDER BY criada LIMIT 60').all()).results;if(req.method==='GET')return json(await lista());const fim=async(erro='')=>json({lista:await lista(),erro});
 if(eu.id!==await conf(db,'dono'))return fim('permissao');const o=JSON.parse((await req.text()).slice(0,1000)),id=texto(o.id,24);if(o.op==='apaga'){await db.prepare('DELETE FROM series WHERE id=?').bind(id).run();return fim()}
 const nome=texto(o.nome,60).replace(/\s+/g,' '),temp=Math.trunc(+o.temp)||1,total=Math.trunc(+o.total)||0;if(!nome)return fim('nome');if(total<2||total>40||temp<1||temp>60)return fim('total');
 if((await lista()).some(s=>s.id!==id&&s.nome.toLowerCase()===nome.toLowerCase()&&s.temp===temp))return fim('repetida');if(id)await db.prepare('UPDATE series SET nome=?,temp=?,total=? WHERE id=?').bind(nome,temp,total,id).run();else await db.prepare('INSERT INTO series VALUES (?,?,?,?,?)').bind(sorte(5),nome,temp,total,Date.now()).run();return fim()}

// Transmissao pela Cloudflare (Realtime SFU). CF_APP_SECRET fica so aqui; a pagina nunca ve
// O limite gratis e de 1.000 GB por mes. Com 900 nao abre mais nenhuma conexao nova
const NV_TRAVA=900,NV_TUDO=1000,mesN=()=>new Date().toISOString().slice(0,7);
const gastoN=async db=>(await db.prepare('SELECT coalesce(sum(bytes),0) n FROM nuvem WHERE mes=?').bind(mesN()).first()).n/1e9;
async function sfu(env,cam,metodo,corpo){const r=await fetch((env.SFU_BASE||'https://rtc.live.cloudflare.com/v1')+'/apps/'+env.CF_APP_ID+'/sessions/'+cam,{method:metodo,headers:{authorization:'Bearer '+env.CF_APP_SECRET,...(corpo?{'content-type':'application/json'}:{})},body:corpo?JSON.stringify(corpo):undefined}),d=await r.json().catch(()=>({})),ruim=d.errorCode||(d.tracks||[]).find(x=>x.errorCode)?.errorCode;if(!r.ok||ruim){console.log('sfu',cam.replace(/^[0-9a-f]{20,}/,'*'),r.status,ruim||'',d.errorDescription||(d.tracks||[]).find(x=>x.errorCode)?.errorDescription||'');throw Object.assign(Error('sfu'),{cod:String(ruim||r.status)})}return d}
async function nuvem(req,env,db,eu,pub){const ligado=!!(env.CF_APP_ID&&env.CF_APP_SECRET);
 if(req.method==='GET')return json({ligado,gb:ligado?await gastoN(db):0,trava:NV_TRAVA,tudo:NV_TUDO});if(!ligado)return json({erro:'desligado'});
 const b=await req.text();if(b.length>60000)return json({erro:'grande'},413);const o=JSON.parse(b),sid=texto(o.sid,80),passe=s=>resumo(env.CF_APP_SECRET+':'+s+':'+eu.id),RID=/^[abc]$/,MID=/^\w{1,16}$/,sdp=String(o.sdp||''),a=Date.now();
 try{
  if(o.op==='publica'||o.op==='assiste'){if(await gastoN(db)>=NV_TRAVA)return json({erro:'limite'})}
  if(o.op==='publica'){if(!pub&&!await pode(db,eu))return json({erro:'permissao'},403);const ts=['a','b','c','s'].map(n=>({location:'local',mid:String(o.mids?.[n]??''),trackName:n}));if(ts.some(x=>!MID.test(x.mid))||!sdp.startsWith('v=0'))return json({erro:'pedido'},400);
   const s=(await sfu(env,'new','POST')).sessionId,r=await sfu(env,s+'/tracks/new','POST',{sessionDescription:{type:'offer',sdp},tracks:ts});
   await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind(o.s60?'nuvem60':'nuvem',JSON.stringify({sid:s,quando:a})).run();return json({sid:s,sdp:r.sessionDescription.sdp})}
  const p=texto(o.pub,80),vale=async()=>!!p&&(await Promise.all(['nuvem','nuvem60'].map(k=>conf(db,k)))).some(v=>{try{return JSON.parse(v).sid===p}catch{return false}});
  if(o.op==='assiste'){const rid=RID.test(o.rid)?o.rid:'a';if(!await vale())return json({erro:'sumiu'});
   const s=(await sfu(env,'new','POST')).sessionId,r=await sfu(env,s+'/tracks/new','POST',{tracks:[{location:'remote',sessionId:p,trackName:rid},{location:'remote',sessionId:p,trackName:'s'}]});
   await db.prepare('INSERT OR IGNORE INTO nuvem VALUES (?,?,0,?)').bind(s,mesN(),a).run();return json({sid:s,passe:await passe(s),mid:r.tracks.find(x=>x.trackName===rid).mid,sdp:r.sessionDescription.sdp})}
  // daqui para baixo, so quem abriu a conexao mexe nela
  if(!/^\w{10,80}$/.test(sid)||o.passe!==await passe(sid))return json({erro:'passe'},403);
  if(o.op==='responde'){if(!sdp.startsWith('v=0'))return json({erro:'pedido'},400);await sfu(env,sid+'/renegotiate','PUT',{sessionDescription:{type:'answer',sdp}});return json({ok:true})}
  // nunca diminui, e nao aceita mais do que daria para receber desde que a conexao abriu (40 Mbps)
  if(o.op==='gasto'){const n=Math.trunc(+o.bytes)||0;if(n>0)await db.prepare('UPDATE nuvem SET bytes=max(bytes,min(?1,(?2-quando+30000)*5000)) WHERE sid=?3').bind(n,a,sid).run();return json({ok:true})}
  return json({erro:'op'},400)}catch(e){if(e.message==='sfu')return json({erro:'cloudflare '+e.cod});throw e}}

export async function onRequest(ctx){const {request:req,env,params}=ctx,rota=(params.rota||[]).join('/'),m=req.method,db=env.DB;
 try{
  if(rota==='entrar'&&m==='GET')return await entrar(ctx);if(rota==='volta'&&m==='GET')return await volta(ctx);
  if(m!=='GET'&&req.headers.get('origin')!==new URL(req.url).origin)return json({erro:'origem'},403);
  if(rota.startsWith('i/')&&m==='GET'){const cod=rota.slice(2);if(!/^[a-z2-9]{8}$/.test(cod))return json({erro:'nao achei'},404);const r=await db.prepare('SELECT dados FROM ingressos WHERE cod=?').bind(cod).first();if(!r)return json({erro:'nao achei'},404);const t=JSON.parse(r.dados),eu=await quem(req,db);
   delete t.ouro;const ou=JSON.parse(r.dados).ouro;if(!eu)return json({...t,ouro:ou?'1':'',txt:'',gente:[],turma:t.turma,cod,publico:true});
   const {results}=await db.prepare('SELECT dados FROM ingressos WHERE sessao=? ORDER BY mudou LIMIT 30').bind(t.id).all();return json({...t,ouro:ou?'1':'',cod,notas:results.map(x=>JSON.parse(x.dados)).filter(x=>x.nota).map(x=>({p:x.p,nota:x.nota,txt:x.txt}))})}
  // o programinha do dono le com um codigo proprio; a cabine, logada, avisa o que esta passando
  if(rota==='agora'&&m==='GET'){const c=(req.headers.get('authorization')||'').replace(/^Bearer /,''),h=await conf(db,'presenca');if(!h||!c||await resumo(c)!==h)return json({erro:'codigo'},401);let a;try{a=JSON.parse(await conf(db,'agora'))}catch{}return json(a&&a.filme&&a.dono!==false&&Date.now()-a.quando<100000?a:{filme:false})}
  if(rota.startsWith('flyer/')&&m==='GET'){const r=await db.prepare('SELECT img FROM flyers WHERE sessao=?').bind(rota.slice(6)).first();if(!r)return json({erro:'sem flyer'},404);return new Response(Uint8Array.from(atob(r.img),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'public, max-age=604800','x-content-type-options':'nosniff'}})}
  const eu=await quem(req,db);if(rota==='eu'&&m==='GET'){if(!eu)return json({eu:null});return json({eu:{cod:await codP(eu.id),nome:eu.nome,temFoto:!!eu.foto,dono:eu.id===await conf(db,'dono'),cabine:!!await pode(db,eu),pontos:(await carteira(db,eu.id)).saldo,titulo:(await titulosDe(db,eu.id,eu.id===await conf(db,'dono'))).titulo,foto:urlCara(await codP(eu.id),(await db.prepare('SELECT quando FROM caras WHERE pessoa=?').bind(eu.id).first())?.quando),boneco:await db.prepare('SELECT b,c,coalesce((SELECT a FROM visual WHERE pessoa=bonecos.pessoa),0) a FROM bonecos WHERE pessoa=?').bind(eu.id).first()},sala:await conf(db,'sala')})}
  if(eu&&Date.now()-eu.vista>60000)ctx.waitUntil(db.prepare('UPDATE pessoas SET vista=? WHERE id=?').bind(Date.now(),eu.id).run());
  if(rota==='agenda'&&(m==='GET'||m==='POST'))return await agenda(req,db,eu);
  // so na copia de teste, que tem banco separado: NUVEM_TESTE nao existe no site de verdade
  if(rota==='nuvem'&&env.NUVEM_TESTE&&req.headers.get('x-teste')===env.NUVEM_TESTE)return await nuvem(req,env,db,{id:'teste'},true);
  if(!eu)return json({erro:'entre primeiro'},401);
  if(rota==='nuvem'&&(m==='GET'||m==='POST'))return await nuvem(req,env,db,eu);
  if(rota==='foto'&&m==='GET'){if(!eu.foto||!eu.foto.startsWith('https://cdn.discordapp.com/'))return json({erro:'sem foto'},404);const r=await fetch(eu.foto);if(!r.ok||!/^image\//.test(r.headers.get('content-type')||''))return json({erro:'sem foto'},404);return new Response(r.body,{headers:{'content-type':r.headers.get('content-type'),'cache-control':'private, max-age=3600','x-content-type-options':'nosniff'}})}
  if(rota==='boneco'&&m==='POST'){const o=JSON.parse((await req.text()).slice(0,200)),n=x=>Math.min(99,Math.abs(x|0)),meus=await temLoja(db,eu),c0=n(o.c),c=eu.id===await conf(db,'dono')||c0>8&&meus.includes('cor'+c0)?c0:c0%8,a=n(o.a);if(a===0||meus.includes('ac'+a))await db.prepare('INSERT OR REPLACE INTO visual VALUES (?,?)').bind(eu.id,a).run();/* cor 8 = branco, so do dono */await db.batch([db.prepare('INSERT OR REPLACE INTO bonecos VALUES (?,?,?)').bind(eu.id,n(o.b),c),db.prepare('UPDATE vou SET b=?,c=? WHERE pessoa=?').bind(n(o.b),c,eu.id)]);return json({ok:true})}
  if(rota==='cara'&&m==='POST'){const x=await req.text();if(x.length>20000)return json({erro:'grande'},413);const im=String(JSON.parse(x).img||''),a=Date.now();if(im&&(im.length>=16000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(im)))return json({erro:'imagem'});
   await (im?db.prepare('INSERT OR REPLACE INTO caras VALUES (?,?,?)').bind(eu.id,im.slice(23),a):db.prepare('DELETE FROM caras WHERE pessoa=?').bind(eu.id)).run();return json({erro:'',foto:im?urlCara(await codP(eu.id),a):''})}
  if(rota.startsWith('cara/')&&m==='GET'){const {results:l}=await db.prepare('SELECT pessoa FROM caras LIMIT 300').all();for(const x of l)if(await codP(x.pessoa)===rota.slice(5)){const r=await db.prepare('SELECT img FROM caras WHERE pessoa=?').bind(x.pessoa).first();return new Response(Uint8Array.from(atob(r.img),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'private, max-age=604800','x-content-type-options':'nosniff'}})}return json({erro:'sem foto'},404)}
  if(rota==='series'&&(m==='GET'||m==='POST'))return await series(req,db,eu);
  if((rota==='perfil'||rota.startsWith('perfil/'))&&m==='GET')return await perfil(db,eu,rota.slice(7));
  if(rota==='titulo'&&m==='POST'){const k=texto(JSON.parse((await req.text()).slice(0,200)).k,20),t=await titulosDe(db,eu.id,eu.id===await conf(db,'dono'));if(!t.titulos.some(x=>x.k===k&&x.tem))return json({erro:'bloqueado'});await db.prepare('INSERT OR REPLACE INTO titulos VALUES (?,?)').bind(eu.id,k).run();return json({erro:''})}
  if(rota==='membros'&&(m==='GET'||m==='POST'))return await membros(req,db,eu);
  if(rota==='gerencia'&&(m==='GET'||m==='POST'))return await gerencia(req,db,eu);
  if(rota==='pontos'&&(m==='GET'||m==='POST'))return await pontos(req,db,eu);
  if(rota==='hall'&&(m==='GET'||m==='POST'))return await hall(req,db,eu);
  if(rota==='historico'&&m==='GET')return await historico(db);
  if(rota==='loja'&&(m==='GET'||m==='POST'))return await loja(req,db,eu);
  if(rota==='visuais'&&m==='GET')return await visuais(db);
  if(rota.startsWith('hall/')&&m==='GET'){const r=await db.prepare('SELECT img FROM fotos WHERE cod=?').bind(rota.slice(5)).first();if(!r)return json({erro:'sem foto'},404);return new Response(Uint8Array.from(atob(r.img),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'private, max-age=604800','x-content-type-options':'nosniff'}})}
  if(rota==='ingressos'&&(m==='GET'||m==='PUT'))return await ingressos(req,db,eu);
  if(rota==='cabine'&&m==='POST')return await cabine(req,db,eu);
  if(rota==='agora'&&m==='POST'){const pp=await pode(db,eu);if(!pp)return json({erro:'permissao'},403);const o=JSON.parse((await req.text()).slice(0,1000)),a=Date.now();await db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').bind('agora',JSON.stringify({dono:pp==='dono',filme:!!o.filme,jg:!!o.jg,nome:texto(o.nome,80),pausado:!!o.pausado,turma:Math.max(0,Math.min(99,o.turma|0)),ini:Math.max(a-864e5,Math.min(a,+o.ini||a)),quando:a})).run();return json({ok:true})}
  if(rota==='roletas'&&(m==='GET'||m==='POST'))return await roletas(req,db,eu);
  if(rota==='sair'&&m==='POST'){await db.prepare('DELETE FROM sessoes WHERE hash=?').bind(await resumo(cookie(req,'__Host-gato'))).run();return json({ok:true},200,{'set-cookie':poe('__Host-gato','',0)})}
  if(rota==='conta'&&m==='DELETE'){await db.batch(['ingressos','sessoes','passes','vou','bonecos','pontos','jogadas','titulos','caras','carimbados'].map(t=>db.prepare(`DELETE FROM ${t} WHERE pessoa=?`).bind(eu.id)).concat(db.prepare('DELETE FROM pessoas WHERE id=?').bind(eu.id)));return json({ok:true},200,{'set-cookie':poe('__Host-gato','',0)})}
  return json({erro:'nao existe'},404)
 }catch(e){console.log('erro',rota,e.message);return rota==='volta'?vai(SITE+'/?login=erro'):json({erro:'falhou'},500)}}
