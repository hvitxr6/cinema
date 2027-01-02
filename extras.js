// Reacoes, votacao, nota no fim e ingressos. Usa $, cria, boneco, limpaPessoa, ingresso.
const REACOES=[['😱','Susto'],['😂','Risada'],['😭','Choro'],['❤️','Amei'],['🍿','Pipoca'],['👏','Palmas'],['abs','Absolute Cinema']];
const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pinta1=(e,i)=>{if(REACOES[i][0]==='abs')e.innerHTML=unico(ABSOLUTO);else e.textContent=REACOES[i][0]};
function sobe(cx,i){if(!REACOES[i]||cx.children.length>24)return;const e=cria('span','sobe'+(REACOES[i][0]==='abs'?' grande':''));pinta1(e,i);e.style.right=(REACOES[i][0]==='abs'?20:10+Math.random()*120)+'px';e.style.setProperty('--d',(Math.random()*50-25)+'px');cx.append(e);setTimeout(()=>e.remove(),calmo?1800:REACOES[i][0]==='abs'?4200:3400)}
const notaTxt=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:1}),estrelaTxt=v=>'⭐'.repeat(Math.floor(v))+(v%1?'½':'');
const minSeg=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const MINIMO=+(sessionStorage.minimo??300000); // so pede nota e da ingresso se o filme rodou 5 minutos

let usaOuro=null;
// ---- Ingressos: iguais para a galera e para a cabine
const guarda=()=>{try{return JSON.parse(localStorage.ingressos||'[]')}catch{return []}};
// carimbos da turma que saem do historico de cada um: confirmou e veio, dupla, serie completa ate aqui, voltou
function daHistoria(t,l,p,ini){const c=[],v=l.filter(x=>x.id!==t.id),dia=x=>{const m=/(\d\d)\/(\d\d)\/(\d{4})/.exec(x.data||'');return m?Date.UTC(+m[3],m[2]-1,+m[1]):0};
 if(typeof PROGRAMACAO!=='undefined'&&PROGRAMACAO.some(s=>s.eu&&s.quando&&Math.abs(s.quando-ini)<4*36e5))c.push('confirmou');
 for(const g of t.gente||[])if(g.n&&g.n!==p.n){const n=1+v.filter(x=>(x.gente||[]).some(y=>y.n===g.n)).length;if(n%5===0){c.push('parceiro');break}}
 const s=typeof serieDe==='function'&&serieDe(t.titulo);if(s){const top=Math.max(...s.eps);if(top>=2){const vi=new Set(s.eps);for(const x of v){const o=serieDe(x.titulo);if(o&&o.s===s.s)o.eps.forEach(e=>vi.add(e))}if(Array.from({length:top},(_,i)=>i+1).every(e=>vi.has(e)))c.push('serie')}}
 const u=Math.max(0,...v.map(dia));if(u&&dia(t)-u>30*864e5)c.push('voltou');
 const sem=1+v.filter(x=>{const z=dia(t)-dia(x);return dia(x)&&z>=0&&z<7*864e5}).length;if(sem%3===0)c.push('sequencia');
 if(typeof t.lugar==='number'){let s=1;for(let i=v.length-1;i>=0&&v[i].lugar===t.lugar;i--)s++;if(s>=3&&s%3===0)c.push('cativo');const lu=new Set(v.map(x=>x.lugar).filter(x=>typeof x==='number'));if(!lu.has(t.lugar)&&(lu.size+1)%5===0)c.push('troca')}return c}
function fazIngresso(fim,p,lugar,nota,txt){const l=guarda();let t=l.find(x=>x.id===fim.id);if(!t){t={id:fim.id,num:(l.at(-1)?.num||0)+1};l.push(t)}const d=new Date(fim.ini),marco=MARCO_C[t.num];
 Object.assign(t,{titulo:fim.titulo,data:fmt({day:'2-digit',month:'2-digit',year:'numeric'},d),hora:fmt({hour:'2-digit',minute:'2-digit'},d).replace(':','h'),ouro:fim.ouro||t.ouro||'',lugar:lugar||1,turma:fim.turma,gente:fim.gente,tema:fim.tema,min:(fim.min&&!NA_CABINE&&self.viuMin!=null?self.viuMin:fim.min)||t.min||0,carimbos:[...new Set([...(marco?[marco]:[]),...carsDe(t),...(fim.carimbos||[])])].slice(0,MAX_C),nota:nota||t.nota||0,txt:nota?txt:t.txt||'',p});
 if(!t.hist){t.hist=1;try{t.carimbos=[...new Set([...t.carimbos,...daHistoria(t,l,p,fim.ini)])].slice(0,MAX_C)}catch{}}
 while(l.length>200)l.shift();try{localStorage.ingressos=JSON.stringify(l)}catch{}return t}
// Clicou, vira: frente e verso
const cartao=t=>{const b=cria('button','cartao'+(t.ouro&&!t.usado?' ouro':''));b.type='button';b.title='Ver de perto';b.setAttribute('aria-label','Ver de perto o ingresso de '+t.titulo);const d=cria('span','giro'),f=cria('span','lado'),v=cria('span','lado atras');f.innerHTML=ingresso(t);v.innerHTML=verso(t);d.append(f,v);b.append(d);b.onclick=()=>perto(t);return b};
// Pega o ingresso na mao
let mao=null;function perto(t,soVer){const dg=$('perto'),p=$('pertoP'),agora=soVer?t:guarda().find(x=>x.id===t.id)||t;$('pertoB').hidden=!!soVer;mao?.solta();dg.classList.remove('alto');p.innerHTML=pecaHTML(ingresso(agora),verso(agora),!!agora.ouro,MATERIAL[matDe(agora)]);if(!dg.open)dg.showModal();mao=segura(p,p.firstElementChild);p.focus({preventScroll:true});$('pertoB').onclick=()=>baixa(agora,mao.atras());const q=$('pertoQ');q.hidden=!agora.cod;q.href='/i/'+(agora.cod||'')}
function largar(){mao?.solta();mao=null;$('perto').close()}
const abreCol=()=>{const ja=pintaColecoes($('coleS')),l=guarda().reverse().filter(t=>!ja.has(t.id)||t.ouro&&!t.usado),cx=$('cole');$('coleO').hidden=!ja.size||!l.length;cx.replaceChildren();for(const t of l){const x=cria('div','item'),c=cartao(t),b=cria('button','s','Baixar');b.type='button';b.setAttribute('aria-label','Baixar o ingresso de '+t.titulo);b.onclick=()=>baixa(t,c.classList.contains('virado'));const l=cria('div','l');l.append(b);x.append(c,l);if(t.ouro&&!t.usado&&usaOuro){const u=cria('button','','Usar o dourado');u.type='button';u.onclick=()=>usaOuro(t,x);l.append(u)}cx.append(x)}$('colecao').showModal()};
// baixa como imagem, com a letra certa dentro
let letra;const fonte=()=>letra||(letra=(async()=>{try{const c=await(await fetch('https://fonts.googleapis.com/css2?family=Figtree:wght@500;800&display=swap')).text(),bl=c.split('/* latin */').slice(1);let s='';for(const b of bl){const u=b.match(/url\((https:[^)]+)\)/)?.[1],w=b.match(/font-weight:\s*([\d ]+)/)?.[1];if(!u)continue;const a=new Uint8Array(await(await fetch(u)).arrayBuffer());let x='';for(let i=0;i<a.length;i+=8192)x+=String.fromCharCode(...a.subarray(i,i+8192));s+=`@font-face{font-family:Figtree;font-weight:${w};src:url(data:font/woff2;base64,${btoa(x)})}`}return s}catch{return ''}})());
async function png(t,atras){const s=(atras?verso:ingresso)(t,await fonte()).replace('<svg ','<svg width="1800" height="720" '),i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await i.decode();await new Promise(r=>setTimeout(r,120));const c=document.createElement('canvas');c.width=1800;c.height=720;c.getContext('2d').drawImage(i,0,0,1800,720);return c}
async function baixa(t,atras){const c=await png(t,atras),a=document.createElement('a');a.download='ingresso-'+t.titulo.normalize('NFD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase()+(atras?'-verso':'')+'.png';a.href=c.toDataURL('image/png');a.click()}

function extrasDono({manda,pessoas,fala}){
 const ritmo=new Map();let voto=null,ses=null;
 const souEu=()=>{try{return limpaPessoa(JSON.parse(localStorage.dono))}catch{return {n:'Cabine',b:6,c:0,f:''}}};
 const gente=()=>[souEu(),...pessoas.values()].slice(0,10).map(p=>({n:p.n,b:p.b,c:p.c}));
 // ingresso: automatico pelo nome do filme, ou o que a cabine escolher
 const enche=(s,o,vazio)=>{s.append(new Option(vazio,''));for(const [k,v] of Object.entries(o))s.append(new Option(v.nome,k))};
 enche($('ingT'),INGRESSOS,'Automático pelo nome');enche($('avT'),INGRESSOS,'Automático pelo nome');
 // carimbos: quais, para quem. Antes do fim ficam esperando; depois entram no ingresso na hora
 const pend=new Map(),escC=new Set(),escP=new Set();let ultimo=null;
 // quem chegou quando (a primeira vez), para os carimbos de chegada; o horario marcado vem da agenda
 const chegada=new Map();
 const marcaHora=async()=>{if(!CONTA.eu)return;try{const d=await api('agenda'),p=(d.lista||[]).filter(p=>p.quando&&Math.abs(p.quando-Date.now())<4*36e5).sort((a,b)=>Math.abs(a.quando-Date.now())-Math.abs(b.quando-Date.now()))[0];if(p&&ses)ses.marcado=p.quando}catch{}};
 const daTurma=()=>{const r=new Map();if(!ses?.aberta)return r;const ref=ses.marcado||ses.ini,l=[...pessoas.values()],top=Math.max(0,...l.map(p=>ses.rea.get(p.cid)||0)),tt=Math.max(0,...l.map(p=>ses.tom.get(p.cid)||0)),mt=Math.max(0,...l.map(p=>ses.msg.get(p.cid)||0)),ord=l.filter(p=>chegada.has(p.cid)).sort((a,b)=>chegada.get(a.cid)-chegada.get(b.cid));
  for(const p of l){const c=[],t=chegada.get(p.cid);if(l.length>1&&ord[0]===p)c.push('pioneiro');if(t&&t<=ref-6e5)c.push('cedo');else if(t&&t<=ref+12e4)c.push('pontual');if(top>=15&&(ses.rea.get(p.cid)||0)===top)c.push('animado');if(t&&t<=ses.ini+12e4&&(ses.longe.get(p.cid)||0)<6e4&&!ses.fora.has(p.cid))c.push('colado');if(tt>=3&&(ses.tom.get(p.cid)||0)===tt)c.push('tomate');if(l.length>=2&&t&&t<=ses.ini+12e4&&!ses.msg.get(p.cid)&&!ses.rea.get(p.cid))c.push('quieto');if(t&&t>ses.ini+6e5)c.push('atrasado');if(ses.wc.has(p.cid))c.push('banheiro');if(mt>=20&&(ses.msg.get(p.cid)||0)===mt)c.push('falou');c.push(...tambem(p.b,p.n));r.set(p.cid,c)}r.set('dono',tambem(souEu().b,CONTA.eu?.nome||souEu().n));return r};
 const tambem=(b,n)=>{const c=[],tm=$('tema').value,fx=typeof faixa!=='undefined'&&faixa[tm];if(fx&&b>=fx[0]&&b<fx[1])c.push('camisa');const rq=quemGirou.get(plano(ses.titulo))||quemGirou.get(plano(String(ses.titulo).split(/\s*[,:(]|\s[-–]\s/)[0])),a=plano(n);if(rq&&a&&(rq===a||rq.split(' ')[0]===a.split(' ')[0]))c.push('girou');return c};
 document.addEventListener('jogouD',e=>{if(ses&&!ses.aberta&&e.detail.k==='tomate')ses.tom.set(e.detail.cid,(ses.tom.get(e.detail.cid)||0)+1)});
 // nota certeira: 2 minutos depois do fim, quem deu a nota igual a media (com 3 notas ou mais)
 const certeira=id=>{if(!ses||ses.id!==id)return;const n=[...ses.notas.entries()],m=n.length?Math.round(n.reduce((s,[,x])=>s+x.v,0)/n.length*2)/2:0,dar=new Map(),poe1=(cid,k)=>dar.set(cid,[...(dar.get(cid)||[]),k]);if(n.length>=2)poe1(n[0][0],'primnota');if(n.length>=3)for(const [cid,x] of n){if(x.v===m)poe1(cid,'certeira');else if(x.v<=m-2)poe1(cid,'contra')}
  for(const [cid,c] of dar){if(cid==='dono'){if(meuFim&&meuFim.id===id){const x=ses.notas.get('dono');meuFim.carimbos=[...new Set([...(meuFim.carimbos||[]),...c])].slice(0,MAX_C);meuIngresso(meuFim,x.v,x.txt)}continue}for(const [pid,p] of pessoas)if(p.cid===cid)manda({t:'carimba',id,c},pid)}};
 const poe=(cid,c)=>{const s=pend.get(cid)||new Set();c.forEach(x=>s.add(x));pend.set(cid,s)};
 // foi a roleta que escolheu? vale o nome inteiro, ou o que vem antes de "ep. 2", "parte 1"...
 let sorteados=new Set();const plano=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const olhaRol=async()=>{if(!CONTA.eu)return;try{const d=await api('roletas');sorteados=new Set([...(d.saiu||[]).map(x=>x.n),...(d.rol||[]).map(r=>r.giro?.ganhou)].map(plano).filter(Boolean));quemGirou=new Map((d.rol||[]).filter(r=>r.giro?.ganhou&&r.giro.por).map(r=>[plano(r.giro.ganhou),plano(r.giro.por)]))}catch{}};let quemGirou=new Map();
 const daRoleta=ti=>sorteados.has(plano(ti))||sorteados.has(plano(String(ti).split(/\s*[,:(]|\s[-–]\s/)[0]));
 // foi o ingresso dourado que escolheu? o dono guarda no navegador o que cada dourado pediu
 const daOuro=ti=>{const a=plano(ti),b=plano(String(ti).split(/\s*[,:(]|\s[-–]\s/)[0]);return ouros().some(o=>{const u=plano(o.usado);return u&&(u===a||u===b)})};
 document.addEventListener('conta',olhaRol);
 const auto=()=>{const h=+fmt({hour:'2-digit',hourCycle:'h23'},new Date());return [...(ses&&ultimoEp(ses.titulo)?['final']:[]),...(ses&&daRoleta(ses.titulo)?['roletou']:[]),...(ses&&daOuro(ses.titulo)?['dourada']:[]),...(h>=2&&h<6?['madrugada']:pessoas.size>=8?['casacheia']:[])]};
 const extraIng=()=>({tema:$('ingT').value||temaDe(ses.titulo),carimbos:[...(pend.get('*')||[])].concat(auto()).slice(0,MAX_C)});
 const nomeDe=cid=>cid==='*'?'Todo mundo':cid==='dono'?'Você':[...pessoas.values()].find(p=>p.cid===cid)?.n||pend.get(cid)?.n||'Quem saiu';
 // depois do ingresso geral, manda os de cada um
 const entrega=f=>{const tu=f.id===ses?.id?daTurma():new Map();for(const [id,p] of pessoas){const c=[...new Set([...(pend.get(p.cid)||[]),...(tu.get(p.cid)||[])])];if(c.length)manda({t:'carimba',id:f.id,c},id)}if(tu.size){chegada.clear();for(const p of pessoas.values())chegada.set(p.cid,Date.now())}f.carimbos=[...new Set([...(f.carimbos||[]),...(pend.get('dono')||[]),...(tu.get('dono')||[])])];ultimo=f;pend.clear();escC.clear();escP.clear();pintaCar();return f};
 let grupo='Da sessão';const abasC=Object.keys(GRUPOS_C).map(g=>{const b=cria('button','',g);b.type='button';b.onclick=()=>{grupo=g;pintaCar()};$('carG').append(b);return [g,b]});
 function pintaCar(){for(const [g,b] of abasC){const n=GRUPOS_C[g].filter(k=>escC.has(k)).length;b.textContent=g+(n?' ('+n+')':'');b.setAttribute('aria-pressed',g===grupo)}
  for(const b of $('carE').children){const x=escC.has(b.dataset.k);b.hidden=!GRUPOS_C[grupo].includes(b.dataset.k);b.classList.toggle('on',x);b.setAttribute('aria-pressed',x)}
  const cx=$('carP');cx.replaceChildren();for(const [cid,p] of [['*',null],['dono',souEu()],...[...pessoas.values()].map(p=>[p.cid,p])]){const b=cria('button','chip'+(escP.has(cid)?' on':''));b.type='button';b.setAttribute('aria-pressed',escP.has(cid));if(p)b.append(figura(p));b.append(cid==='*'?'Todo mundo':cid==='dono'?p.n+' (você)':p.n);b.onclick=()=>{if(escP.has(cid))escP.delete(cid);else{if(cid==='*')escP.clear();else escP.delete('*');escP.add(cid)}pintaCar()};cx.append(b)}
  $('carQ').textContent=ultimo?'Entra agora no ingresso de '+ultimo.titulo+'.':'Sai no ingresso do fim da sessão.';$('carB').disabled=!escC.size||!escP.size;
  const l=$('carL');l.replaceChildren();for(const [cid,s] of pend){const d=cria('div','m av',nomeDe(cid)+': '+[...s].map(k=>CARIMBOS[k].nome).join(', ')),b=cria('button','s','Tirar');b.type='button';b.onclick=()=>{pend.delete(cid);pintaCar();mostraIng()};d.append(b);l.append(d)}}
 for(const k of Object.values(GRUPOS_C).flat()){const v=CARIMBOS[k],b=cria('button');b.type='button';b.dataset.k=k;b.title=v.nome;b.setAttribute('aria-label',v.nome);b.innerHTML='<svg viewBox="-36 -36 72 72" aria-hidden="true">'+v.meio('#3A101C')+'</svg>';b.append(cria('span','',v.nome));b.onclick=()=>{if(escC.has(k))escC.delete(k);else if(escC.size<MAX_C)escC.add(k);pintaCar()};$('carE').append(b)}
 $('carB').onclick=()=>{const c=[...escC],todos=escP.has('*'),n=c.map(k=>CARIMBOS[k].nome).join(' e ');
  if(ultimo){const alvo=[...pessoas].filter(([,p])=>todos||escP.has(p.cid));for(const [id] of alvo)manda({t:'carimba',id:ultimo.id,c},id);if(todos||escP.has('dono')){ultimo.carimbos=[...new Set([...(ultimo.carimbos||[]),...c])].slice(0,MAX_C);meuIngresso(ultimo)}const quem=todos?['a galera toda']:[...alvo.map(([,p])=>p.n),...(escP.has('dono')?[souEu().n]:[])];if(quem.length)fala({aviso:'Carimbo '+n+' para '+quem.join(', ')})}
  else for(const cid of escP)poe(cid,c);
  $('carB').textContent=ultimo?'Carimbado':'Guardado para o fim';setTimeout(()=>$('carB').textContent='Carimbar',1600);escC.clear();escP.clear();pintaCar();mostraIng()};
 const mostraIng=()=>{const ti=$('nome').value.trim()||'Cinema',d=new Date();$('ingV').innerHTML=ingresso({titulo:ti,tema:$('ingT').value||temaDe(ti),carimbos:[...(pend.get('*')||[])],data:fmt({day:'2-digit',month:'2-digit',year:'numeric'},d),hora:fmt({hour:'2-digit',minute:'2-digit'},d).replace(':','h'),turma:pessoas.size+1,num:1,id:'previa',p:JSON.parse(localStorage.dono||'{"n":"Galera","b":6,"c":0}')})};
 for(const x of ['ingT'])$(x).addEventListener('change',mostraIng);$('nome').addEventListener('input',mostraIng);mostraIng();
 const premia=()=>mostraIng();
 $('avN').value=localStorage.nome||'';{const x=new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(new Date());$('avD').value=x}
 $('avF').onsubmit=e=>{e.preventDefault();const ti=$('avN').value.trim(),q=new Date($('avD').value+'T'+$('avH').value+':00-03:00');if(!ti||isNaN(q)){$('avE').textContent='Preenche o filme, o dia e a hora.';return}if(!pessoas.size){$('avE').textContent='Ninguém na sala para receber.';return}$('avE').textContent='';const b={id:'av'+q.getTime().toString(36)+ti.length,titulo:ti.slice(0,80),ini:q.getTime(),tema:$('avT').value||temaDe(ti),carimbos:[...(pend.get('*')||[])]};if($('avQ').checked){ses={id:b.id,ini:b.ini,titulo:b.titulo,notas:ses?.id===b.id?ses.notas:new Map(),aberta:true};pintaNotas();const f={...b,turma:pessoas.size+1,gente:gente()};manda({t:'avalia',...f});entrega(f);sorteia(f,$('avO').checked);meuIngresso(f);fala({aviso:'Nota e ingresso: '+b.titulo})}else this_.brinde(b);$('avB').textContent='Entregue';setTimeout(()=>$('avB').textContent='Entregar para quem está na sala',1800)};
 // votacao
 const ops=()=>[...document.querySelectorAll('#vOps input')].map(x=>x.value.trim()).filter(Boolean).slice(0,4);
 const conta=()=>voto.ops.map((_,i)=>[...voto.v.values()].filter(x=>x===i).length);
 const placar=(para)=>voto&&manda({t:'voto',id:voto.id,perg:voto.perg,ops:voto.ops,tot:conta(),fim:voto.fim},para);
 function pintaVoto(){const a=!!voto&&!voto.fim;$('vForm').hidden=!!voto;$('vRes').hidden=!voto;if(!voto)return;$('vTit').textContent=voto.perg;barrasVoto($('vBar'),voto.ops,conta());$('vFecha').textContent=a?'Encerrar votação':'Nova votação'}
 $('vForm').onsubmit=e=>{e.preventDefault();const o=ops(),p=$('vPerg').value.trim();if(!p||o.length<2){$('vErro').textContent='Escreve a pergunta e pelo menos duas opções.';return}$('vErro').textContent='';voto={id:Date.now(),perg:p.slice(0,80),ops:o.map(x=>x.slice(0,40)),v:new Map(),fim:false};pintaVoto();placar();fala({aviso:'Votação: '+voto.perg})};
 $('vFecha').onclick=()=>{if(!voto.fim){voto.fim=true;const t=conta(),m=Math.max(...t),g=voto.ops.filter((_,i)=>t[i]===m);placar();fala({aviso:m?(g.length>1?'Empate: '+g.join(' e '):'Ganhou: '+g[0]):'Ninguém votou'})}else{voto=null;document.querySelectorAll('#vForm input').forEach(x=>x.value='')}pintaVoto()};
 // nota
 function pintaNotas(){if(!ses)return;$('nota').hidden=false;const n=[...ses.notas.values()],m=n.length?n.reduce((s,x)=>s+x.v,0)/n.length:0;$('nTit').textContent=ses.titulo+(n.length?': '+notaTxt(m)+' de média':'');const cx=$('nLista');cx.replaceChildren();if(!n.length)cx.append(cria('p','','Esperando as notas da galera.'));for(const x of n){const l=cria('div','m');l.append(figura(x.p));const d=cria('div');d.append(cria('strong','',x.p.n+' '+estrelaTxt(x.v)),document.createTextNode(x.txt));l.append(d);cx.append(l)}$('nCopia').hidden=!n.length;return m}
 const texto=()=>{const n=[...ses.notas.values()],m=n.reduce((s,x)=>s+x.v,0)/n.length;return '# ⭐ '+notaTxt(m)+' de média\n-# '+ses.titulo+', '+n.length+(n.length===1?' nota':' notas')+'\n\n'+n.map(x=>'> **'+x.p.n.replace(/[*_~`|>\\]/g,'')+'** '+estrelaTxt(x.v)+(x.txt?'\n> '+x.txt.replace(/[`\\]/g,'').replace(/@/g,'@\u200b'):'')).join('\n> \n')};
 $('nCopia').onclick=async()=>{await navigator.clipboard.writeText(texto());$('nCopia').textContent='Copiado';setTimeout(()=>$('nCopia').textContent='Copiar para o reviews',1500)};
 // a cabine tambem ganha o seu
 const ouros=()=>{try{return JSON.parse(localStorage.ouros||'[]')}catch{return []}};
 const sorteia=(f,liga)=>{const l=ouros();if(!liga||!pessoas.size||l.some(x=>x.id===f.id))return;const ids=[...pessoas.keys()],r=crypto.getRandomValues(new Uint32Array(1))[0]%ids.length,id=ids[r],p=pessoas.get(id),tok=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');l.push({id:f.id,tok,n:p.n,titulo:f.titulo});localStorage.ouros=JSON.stringify(l);manda({t:'ouro',id:f.id,tok},id);$('ouroQ').textContent=p.n+' tirou o dourado. A galera fica sabendo em instantes.';setTimeout(()=>{fala({aviso:p.n+' tirou o ingresso dourado!'});manda({t:'festa'})},9000)};
 let meuFim=null;for(let v=5;v>=.5;v-=.5)$('dN').append(new Option(notaTxt(v)+(v===1?' estrela':' estrelas'),v));
 const meuIngresso=(f,nota=0,txt='')=>{meuFim=f;const t=fazIngresso(f,souEu(),'Cabine',nota,txt),c=cartao(t);$('dI').replaceChildren(c);$('dCx').hidden=false;contaSerie(t,$('serD'));$('dB').onclick=()=>baixa(t,c.classList.contains('virado'))};
 $('dF').onsubmit=e=>{e.preventDefault();const v=+$('dN').value,x=$('dT').value.trim().slice(0,140);if(!v||!meuFim)return;if(ses&&ses.id===meuFim.id){ses.notas.set('dono',{p:souEu(),v,txt:x});const m=pintaNotas();manda({t:'media',id:ses.id,m,n:ses.notas.size})}meuIngresso(meuFim,v,x);$('dS').textContent='Guardado';setTimeout(()=>$('dS').textContent='Dar minha nota',1500)};
 pintaCar();$('dM').onclick=abreCol;$('fechaIng').onclick=()=>$('colecao').close();
 const this_={texto,
  entrou(id){const p=pessoas.get(id);if(p&&!chegada.has(p.cid))chegada.set(p.cid,Date.now());if(p&&ses?.fora.has(p.cid)){ses.longe.set(p.cid,(ses.longe.get(p.cid)||0)+Date.now()-ses.fora.get(p.cid));ses.fora.delete(p.cid)}placar(id);mostraIng()},
  wc(p){if(ses&&!ses.aberta)ses.wc.add(p.cid)},
  saiu(p){if(ses&&!ses.aberta&&!ses.fora.has(p.cid))ses.fora.set(p.cid,Date.now());mostraIng()},mudou(){pintaCar()},
  comecou(){ses={id:Math.random().toString(36).slice(2,12),ini:Date.now(),notas:new Map(),aberta:false,veio:new Map(),rea:new Map(),msg:new Map(),wc:new Set(),tom:new Map(),fora:new Map(),longe:new Map()};olhaRol();marcaHora();$('nota').hidden=true;ultimo=null;pintaCar()},
  zera(){if(ses)ses.ini=Date.now()},
  acabou(titulo){if(!ses||Date.now()-ses.ini<MINIMO)return;ses.titulo=(titulo||'Sessão de cinema').slice(0,80);ses.aberta=true;pintaNotas();const f={id:ses.id,titulo:ses.titulo,ini:ses.ini,min:self.tempoPassado?.()||Math.round((Date.now()-ses.ini)/6e4),turma:pessoas.size+1,...extraIng(),gente:gente()};manda({t:'avalia',...f});entrega(f);sorteia(f,$('ouro').checked);meuIngresso(f);premia();setTimeout(()=>certeira(f.id),12e4)},
  brinde(b){const f={...b,turma:pessoas.size+1,gente:gente()};manda({t:'brinde',...f});entrega(f);sorteia(f,$('avO').checked);$('nota').hidden=false;if(!ses)$('nTit').textContent=b.titulo;meuIngresso(f);fala({aviso:'Ingresso liberado: '+b.titulo})},
  chegou(p,d,id){
   if(d.t==='msg'&&ses&&!ses.aberta)ses.msg.set(p.cid,(ses.msg.get(p.cid)||0)+1);
   if(d.t==='usaouro'){const l=ouros(),o=l.find(x=>x.tok===d.tok&&x.id===d.id),txt=String(d.txt||'').replace(/\s+/g,' ').trim().slice(0,40);if(!o||o.usado||!txt){manda({t:'ouroR',id:d.id,ok:false},id);return true}o.usado=txt;localStorage.ouros=JSON.stringify(l);manda({t:'ouroR',id:d.id,ok:true,txt},id);fala({aviso:p.n+' usou o dourado e escolheu: '+txt});manda({t:'festa'});$('ouroQ').textContent=p.n+' usou o dourado: '+txt;return true}
   if(d.t==='rea'){const i=d.i|0,a=Date.now(),r=(ritmo.get(p)||[]).filter(x=>a-x<4000);if(!REACOES[i]||r.length>=6)return true;r.push(a);ritmo.set(p,r);if(ses)ses.rea.set(p.cid,(ses.rea.get(p.cid)||0)+1);manda({t:'rea',i});sobe($('sobeD'),i);return true}
   if(d.t==='vota'){const i=d.i|0;if(voto&&!voto.fim&&d.id===voto.id&&i>=0&&i<voto.ops.length){voto.v.set(p.cid,i);pintaVoto();placar()}return true}
   if(d.t==='nota'){const v=Math.round(d.v*2)/2;if(ses?.aberta&&d.id===ses.id&&v>=.5&&v<=5){ses.notas.set(p.cid,{p:{...p},v,txt:String(d.txt||'').replace(/\s+/g,' ').trim().slice(0,140)});const m=pintaNotas();manda({t:'media',id:ses.id,m,n:ses.notas.size})}return true}
   return false}};return this_}
function barrasVoto(cx,ops,tot,clica,meu){cx.replaceChildren();const s=tot.reduce((a,b)=>a+b,0);ops.forEach((o,i)=>{const e=cria(clica?'button':'div','op'+(meu===i?' meu':''));e.style.setProperty('--p',(s?100*tot[i]/s:0)+'%');e.append(cria('span','',o),cria('b','',String(tot[i])));if(clica){e.type='button';e.setAttribute('aria-pressed',meu===i);e.onclick=()=>clica(i)}cx.append(e)})}

function extrasGaleria({manda,eu,lugar,mostraDepois,aberta}){
 let voto=null,meu=null,nota=0,fim=null,tb;
 // reacoes
 REACOES.forEach(([,n],i)=>{const b=cria('button');b.type='button';b.title=n+' ('+(i+1)+')';b.setAttribute('aria-label',n);pinta1(b,i);b.onclick=()=>reage(i);$('reas').append(b)});
 const reage=i=>{if(!localStorage.semRea)manda({t:'rea',i})};
 const liga=x=>{localStorage.semRea=x?'':1;$('reaLiga').textContent=x?'Esconder reações':'Mostrar reações';$('reas').classList.toggle('off',!x)};$('reaLiga').onclick=()=>liga(!!localStorage.semRea);liga(!localStorage.semRea);
 $('reagir').onclick=()=>{const x=$('reaCx').hidden;$('reaCx').hidden=!x;$('reagir').setAttribute('aria-expanded',x)};
 addEventListener('keydown',e=>{if(!$('tela').hidden&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!/INPUT|SELECT/.test(document.activeElement?.tagName||'')&&/^[1-7]$/.test(e.key))reage(e.key-1)});
 // votacao
 function pintaVoto(){const v=$('votoT');v.hidden=!voto||voto.some;if(v.hidden)return;$('votoP').textContent=voto.perg;barrasVoto($('votoB'),voto.ops,voto.tot,voto.fim?null:i=>{meu=i;manda({t:'vota',id:voto.id,i});pintaVoto()},meu);$('votoX').textContent=voto.fim?'Votação encerrada':meu==null?'Toca para votar':'Dá para trocar o voto'}
 $('votoF').onclick=()=>{if(voto){voto.some=true;pintaVoto()}};
 // nota com meia estrela
 const pintaN=v=>{[...$('estr').children].forEach((b,i)=>b.style.setProperty('--q',Math.max(0,Math.min(1,v-i))*100+'%'));$('notaV').textContent=v?notaTxt(v)+(v===1?' estrela':' estrelas'):(self.matchMedia('(pointer:coarse)').matches?'Toca nas estrelas':'Passa o mouse e clica')};
 for(let i=0;i<5;i++){const b=cria('span','est');b.onpointermove=e=>pintaN(i+(e.offsetX<b.offsetWidth/2?.5:1));b.onclick=e=>{nota=i+(e.offsetX<b.offsetWidth/2?.5:1);$('estr').setAttribute('aria-valuenow',nota);pintaN(nota)};$('estr').append(b)}
 $('estr').onpointerleave=()=>pintaN(nota);$('estr').onkeydown=e=>{const d={ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5}[e.key];if(d){e.preventDefault();nota=Math.max(.5,Math.min(5,nota+d));$('estr').setAttribute('aria-valuenow',nota);pintaN(nota)}};
 const daIngresso=()=>fazIngresso(fim,eu(),lugar(),nota,$('notaT').value.trim());
 const ver=t=>{$('avaliar').hidden=true;$('premio').hidden=false;{const k=t.id+(t.ouro?'o':'');if(ver.ult!==k&&!(ver.ult===t.id+'o'&&!t.ouro)){ver.ult=k;self.som?.raro(!!t.ouro)}}const c=cartao(t);$('ouroT').hidden=!t.ouro;const fe=contaSerie(t,$('serP'));if(t.ouro||fe)festa();$('meuIng').replaceChildren(c);$('meuIng').className=calmo?'':'sai';$('baixar').onclick=()=>baixa(t,c.classList.contains('virado'));contaIng()};
 $('notaF').onsubmit=e=>{e.preventDefault();if(!nota){$('notaV').textContent='Escolhe as estrelas primeiro';return}manda({t:'nota',id:fim.id,v:nota,txt:$('notaT').value.trim()});ver(daIngresso())};$('pula').onclick=()=>{nota=0;ver(daIngresso())};
 $('brF').onclick=()=>$('brinde').hidden=true;
 // colecao
 // Dourado: guarda e usa quando quiser
 const grava=(id,o)=>{const l=guarda(),t=l.find(x=>x.id===id);if(t){Object.assign(t,o);localStorage.ingressos=JSON.stringify(l)}return t};
 usaOuro=(t,x)=>{if(x.querySelector('form'))return;const f=cria('form','l usa'),i=cria('input'),b=cria('button','','Escolher este');i.maxLength=40;i.placeholder='Qual filme a gente vê?';i.setAttribute('aria-label','Filme que você escolhe');const e=cria('small');f.append(i,b,e);f.onsubmit=v=>{v.preventDefault();const txt=i.value.trim();if(!txt)return;if(!aberta()){e.textContent='Só dá para usar com a sala aberta. Entra numa sessão e tenta de novo.';return}b.disabled=true;e.textContent='Avisando a cabine...';manda({t:'usaouro',id:t.id,tok:t.ouro,txt});setTimeout(()=>{if(b.isConnected&&b.disabled){b.disabled=false;e.textContent='A cabine não respondeu. Tenta de novo.'}},5000)};x.append(f);i.focus()};
 const festa=()=>{if(!calmo)for(let k=0;k<22;k++)setTimeout(()=>{const s=cria('span','conf');s.style.left=Math.random()*100+'vw';s.style.setProperty('--r',Math.random()*720-360+'deg');s.style.background=['#F0C56E','#FFF0DA','#E8404A'][k%3];document.body.append(s);setTimeout(()=>s.remove(),3200)},k*55)};
 const contaIng=self.contaIngressos=()=>{const n=guarda().length;$('abreIng').hidden=!n;$('abreIng').textContent=n===1?'1 ingresso':n+' ingressos'};contaIng();
 $('abreIng').onclick=abreCol;$('fechaIng').onclick=()=>$('colecao').close();
 return {
  saiFilme(){$('reaCx').hidden=true},
  filme(x){if(x&&!$('depois').hidden){$('depois').hidden=true;mostraDepois(false)}},
  chegou(d){
   if(d.t==='rea'){if(!localStorage.semRea&&REACOES[d.i])sobe($('sobe'),d.i);return true}
   if(d.t==='voto'&&Array.isArray(d.ops)){const novo=voto?.id!==d.id;if(novo)meu=null;voto={id:d.id,perg:String(d.perg).slice(0,80),ops:d.ops.slice(0,4).map(x=>String(x).slice(0,40)),tot:d.ops.slice(0,4).map((_,i)=>Math.max(0,d.tot?.[i]|0)),fim:!!d.fim,some:novo?false:voto.some&&!d.fim};pintaVoto();if(d.fim){const v=voto;setTimeout(()=>{if(voto===v){voto.some=true;pintaVoto()}},12000)}return true}
   const le=d=>({min:Math.max(0,Math.min(900,d.min|0)),id:String(d.id).slice(0,24),titulo:String(d.titulo).slice(0,80),ini:+d.ini||Date.now(),turma:Math.max(1,d.turma|0),tema:INGRESSOS[d.tema]?d.tema:'padrao',carimbos:(Array.isArray(d.carimbos)?d.carimbos:[d.carimbo]).filter(k=>CARIMBOS[k]).slice(0,MAX_C),gente:(Array.isArray(d.gente)?d.gente:[]).slice(0,10).map(p=>{const {n,b,c}=limpaPessoa(p);return {n,b,c}})});
   if(d.t==='brinde'){fim=le(d);nota=0;const t=daIngresso();$('votoT').hidden=true;{const x=serieDe(t.titulo);$('brT').textContent=x&&completa(x.s)?'Você completou a temporada! Olha em Meus ingressos.':'Você ganhou um ingresso'}$('brI').replaceChildren(cartao(t));contaIng();$('brinde').hidden=false;clearTimeout(tb);tb=setTimeout(()=>$('brinde').hidden=true,15000);return true}
   if(d.t==='festa'){festa();return true}
   if(d.t==='carimba'){const c=(Array.isArray(d.c)?d.c:[]).filter(k=>CARIMBOS[k]);if(!c.length)return true;if(fim&&fim.id===d.id)fim.carimbos=[...new Set([...(fim.carimbos||[]),...c])];const a=guarda().find(x=>x.id===d.id);if(!a)return true;const t=grava(d.id,{carimbos:[...new Set([...carsDe(a),...c])].slice(0,MAX_C)});if(!$('premio').hidden&&!$('depois').hidden)$('meuIng').replaceChildren(cartao(t));$('brT').textContent=c.length>1?'Você ganhou carimbos':'Você ganhou um carimbo';$('brI').replaceChildren(cartao(t));$('brinde').hidden=false;clearTimeout(tb);tb=setTimeout(()=>$('brinde').hidden=true,12000);return true}
   if(d.t==='ouro'){const tok=String(d.tok||'').slice(0,40);if(fim&&fim.id===d.id)fim.ouro=tok;const t=grava(d.id,{ouro:tok});if(t&&!$('premio').hidden)ver(t);if(t&&!$('brinde').hidden)$('brI').replaceChildren(cartao(t));$('brT').textContent='Você tirou o dourado';return true}
   if(d.t==='ouroR'){if(d.ok){grava(d.id,{usado:String(d.txt).slice(0,40)});if($('colecao').open){$('colecao').close();abreCol()}}else document.querySelectorAll('.usa').forEach(f=>{f.querySelector('small').textContent='A cabine não reconheceu este dourado, ou ele já foi usado.';f.querySelector('button').disabled=false});return true}
   if(d.t==='avalia'){fim=le(d);nota=0;pintaN(0);$('notaT').value='';$('fimTit').textContent=fim.titulo;if(voto?.fim){voto.some=true;pintaVoto()}$('mediaT').textContent='';$('avaliar').hidden=false;$('premio').hidden=true;$('depois').hidden=false;mostraDepois(true);return true}
   if(d.t==='media'){if(fim&&d.id===fim.id){const l=guarda(),t=l.find(x=>x.id===fim.id);if(t){t.media=+d.m||0;localStorage.ingressos=JSON.stringify(l);const c=$('meuIng').querySelector('.atras');if(c)c.innerHTML=verso(t)}}if(fim&&d.id===fim.id)$('mediaT').textContent='Média da turma: '+notaTxt(+d.m||0)+', com '+(d.n|0)+(d.n===1?' nota':' notas');return true}
   return false}}}
