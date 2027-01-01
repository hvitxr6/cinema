// Album de carimbos: o que cada um quer dizer, quais a pessoa ja tem e de qual sessao
const COMO_C={
 estreia:'O filme tinha acabado de sair quando a gente viu.',roletou:'Foi a roleta que escolheu o filme. Entra sozinho.',dupla:'Dois filmes na mesma noite.',maratona:'Vários seguidos, e você ficou até o último.',final:'A temporada da série acabou nesta sessão.',casacheia:'Oito pessoas ou mais na sala quando acabou. Entra sozinho.',madrugada:'O filme terminou entre 2h e 6h da manhã. Entra sozinho.',susto:'Noite de filme de terror.',absoluto:'O filme foi perfeito. Nota máxima da turma.',bomba:'O filme era ruim, e todo mundo amou odiar.',cabeca:'Acabou e ninguém soube explicar o que viu.',silencio:'O filme prendeu tanto que o chat parou.',classico:'Um filme famoso que faltava ver.',denovo:'A gente já tinha visto e quis ver outra vez.',queimada:'Caiu, travou, atrasou, e a sessão saiu mesmo assim.',
 dormiu:'Para quem apagou no meio do filme.',atrasado:'Para quem entrou com o filme já rolando.',falou:'Para quem comentou o filme inteiro.',detetive:'Para quem descobriu o final antes da hora.',spoiler:'Para quem contou o que não devia.',banheiro:'Para quem pediu pausa pra ir ao banheiro.',comida:'Para quem sempre some pra pegar algo pra comer.',contra:'Para quem não gostou quando todo mundo amou.',vilao:'Para quem defendeu o vilão até o fim.',choro:'Para quem chorou. Não adianta negar.',
 anonovo:'Estava na sessão da virada.',niver:'Sessão no aniversário de alguém da turma.',natal:'Sessão na época do Natal.',halloween:'Sessão no Halloween.',
 primeiro:'Sua estreia com a gente. Entra sozinho.',dez:'No seu 10º ingresso. Entra sozinho.',vinte:'No seu 25º ingresso. Entra sozinho.',cinquenta:'No seu 50º ingresso. Entra sozinho.',bruxo:'Viu Harry Potter inteiro com a gente.',arrakis:'Viu Duna inteiro com a gente.'};
let livro=null;
function abreAlbum(direto){const q=i=>document.getElementById(i),dg=q('album'),tem=new Map();for(const t of guarda())for(const k of carsDe(t)){const x=tem.get(k)||{n:0};x.n++;x.t=t.titulo;tem.set(k,x)}
 const B=(c,x,f)=>{const b=cria('button',c,x);b.type='button';b.onclick=e=>{e.stopPropagation();f()};return b},tot=Object.keys(CARIMBOS).length,pgs=[],onde={};let num=1;
 const pg=(c,...x)=>{const p=cria('div','pg '+c);p.append(...x);pgs.push(p);return p};
 // capa, indice e uma parte para cada grupo
 const marca=(t,c)=>{const d=cria('div','lvM');d.style.width=t;d.innerHTML=`<svg viewBox="0 0 100 100" fill="${c}" aria-hidden="true">${MARCA_I}</svg>`;return d},nome=CONTA.eu?.nome||'';
 const capa=cria('div','lvC');capa.append(marca('46%','#F0C56E'),cria('h2','','Álbum de carimbos'),cria('p','',nome?'de '+nome:'Gato na Pipoca'));pg('capa',capa);
 const ind=cria('nav','lvI'),ul=cria('ul');ind.append(cria('h3','','Você tem '+tem.size+' de '+tot),cria('p','','Cada carimbo sai no ingresso da sessão. Cabem até '+MAX_C+' por ingresso. Os apagados ainda faltam.'),ul);pg('folha esq',ind);
 for(const [g,l] of Object.entries(GRUPOS_C)){const por=l.length===6?6:5;onde[g]=pgs.length;const li=cria('li');li.append(B('',g,()=>vaiPara(onde[g])),cria('span','',l.filter(k=>tem.has(k)).length+' de '+l.length));ul.append(li);
  for(let i=0;i<l.length;i+=por){const u=cria('ul','lvL'),h=cria('h3','',g);u.style.setProperty('--n',Math.max(5,por));for(const [j,k] of l.slice(i,i+por).entries()){const x=tem.get(k),it=cria('li',x?'tem':''),d=cria('div');it.style.setProperty('--g',[-7,5,-3,8,-5,4][j]+'deg');it.innerHTML=`<svg viewBox="-72 -72 144 144" aria-hidden="true">${selo(k,'alb'+k,x?'#A31F2B':'#3A101C')}</svg>`;d.append(cria('b','',CARIMBOS[k].nome),cria('p','',COMO_C[k]||''));if(x)d.append(cria('small','',x.n===1?'Ganhou em '+x.t:'Tem '+x.n+', o último em '+x.t));it.append(d);u.append(it)}
   pg('folha '+(pgs.length%2?'esq':'dir'),h,u,cria('span','lvN',String(num++)))}}
 const fim=cria('div','lvC');fim.append(marca('26%','#F0C56E'));pg('capa tras',fim);
 montaLivro(pgs,{direto,rotulo:'Álbum de carimbos',reabre:()=>abreAlbum()})}

// o livro em si: folhas que viram, capa, contracapa, setas e arrastar. Serve para o album de carimbos e para o de ingressos
function montaLivro(pgs,o={}){const q=i=>document.getElementById(i),dg=q('album'),direto=o.direto;dg.setAttribute('aria-label',o.rotulo||'Álbum');
 const um=matchMedia('(max-width:820px)').matches,cx=q('livro');cx.replaceChildren();cx.className=um?'um':'';const fl=[];
 for(let i=0;i<pgs.length;i+=um?1:2){const f=cria('div','fl');f.append(pgs[i]);if(!um)f.append(pgs[i+1]);cx.append(f);fl.push(f)}
 const N=fl.length,max=um?N-1:N;let k=0,tz;
 // folhas viradas ficam empilhadas a esquerda; a que esta virando passa por cima das outras
 const poe=(novo,anima=true)=>{novo=Math.max(0,Math.min(max,novo));const de=k;k=novo;fl.forEach((f,i)=>{const mexe=anima&&(i>=Math.min(de,k)&&i<Math.max(de,k));f.style.transition=anima?'':'none';f.style.transitionDelay=mexe?Math.abs(i-(k>de?de:de-1))*90+'ms':'';f.classList.toggle('vira',i<k);f.style.zIndex=mexe?100+(k>de?N-i:i):i<k?i:N-i});
  clearTimeout(tz);tz=setTimeout(()=>fl.forEach((f,i)=>f.style.zIndex=i<k?i:N-i),anima?900+Math.abs(k-de)*90:0);cx.style.transition=anima?'':'none';cx.dataset.onde=um?'':k===0?'capa':k===N?'fim':'';
  const vis=um?[k]:[2*k-1,2*k];pgs.forEach((p,i)=>p.inert=!vis.includes(i));q('lvAnt').disabled=k===0;q('lvProx').disabled=k===max;q('lvProx').textContent=k===0?'Abrir':'Próxima';q('albN').textContent=k===0?'':vis.map(i=>pgs[i]?.querySelector('h3')?.textContent).filter((t,i,a)=>t&&!t.startsWith('Você')&&a.indexOf(t)===i).join(' e ')};
 const vaiPara=p=>poe(um?p:Math.ceil(p/2));
 livro={mais:()=>poe(k+1),menos:()=>poe(k-1),um,reabre:o.reabre};poe(0,false);cx.getBoundingClientRect();
 cx.onclick=e=>{if(livro.arrastou){livro.arrastou=false;return}if(e.target.closest('button'))return;const r=cx.getBoundingClientRect();um||k===0||e.clientX>r.x+r.width/2?poe(um&&e.clientX<r.x+r.width*.3?k-1:k+1):poe(k-1)};
 if(!dg.open)dg.showModal();q('lvProx').focus();clearTimeout(montaLivro.t);montaLivro.t=setTimeout(()=>{if(dg.open&&k===0)poe(direto===true&&um?2:1)},direto===true?350:1100)}
// Album de ingressos de um colega: so para ver. Tres por pagina, do mais antigo para o mais novo; clicou, abre de perto
function abreAlbumIng(nome,lista){const pgs=[],pg=(c,...x)=>{const p=cria('div','pg '+c);p.append(...x);pgs.push(p);return p};
 const l=[...lista].sort((a,b)=>(a.ord||'')<(b.ord||'')?-1:1),n=l.length,primeiro=l[0],ultimo=l.at(-1);
 const capa=cria('div','lvC');capa.append(cria('h2','','Ingressos de '+nome),cria('p','',n===1?'1 ingresso':n+' ingressos'));pg('capa',capa);
 const ind=cria('div','lvI');ind.append(cria('h3','','Sessões com a gente'),cria('p','',n===1?'Uma sessão, em '+primeiro.data+': '+primeiro.titulo+'.':'A primeira foi '+primeiro.titulo+', em '+primeiro.data+'. A última, '+ultimo.titulo+', em '+ultimo.data+'.'),cria('p','lvDica','Toca num ingresso para ver de perto.'));pg('folha esq',ind);
 let num=1;for(let i=0;i<n;i+=3){const parte=l.slice(i,i+3),u=cria('ul','lvT'),a=parte[0].data,b=parte.at(-1).data;
  for(const x of parte){const li=cria('li'),bt=cria('button','lvTk');bt.type='button';bt.title='Ver de perto';bt.setAttribute('aria-label','Ver de perto o ingresso de '+x.titulo+', '+x.data);bt.innerHTML=ingresso(x);bt.onclick=e=>{e.stopPropagation();perto(x,true)};li.append(bt);u.append(li)}
  pg('folha '+(pgs.length%2?'esq':'dir'),cria('h3','',a===b?a:a+' a '+b),u,cria('span','lvN',String(num++)))}
 if(pgs.length%2===0)pg('folha esq');pg('capa tras',cria('div','lvC'));
 montaLivro(pgs,{rotulo:'Álbum de ingressos de '+nome,reabre:()=>abreAlbumIng(nome,lista)})}
{const q=i=>document.getElementById(i),dg=q('album'),cx=q('livro');for(const [i,d] of [['abreAlb',false],['abreAlbC',true],['abreAlbI',false]]){const b=q(i);if(b)b.onclick=()=>abreAlbum(d)}
 q('fechaAlb').onclick=()=>dg.close();q('lvAnt').onclick=()=>livro.menos();q('lvProx').onclick=()=>livro.mais();
 dg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();livro.mais()}if(e.key==='ArrowLeft'){e.preventDefault();livro.menos()}});dg.onclick=e=>{if(e.target===dg)dg.close()};
 let x0=null;cx.addEventListener('pointerdown',e=>{x0=e.clientX;livro.arrastou=false});cx.addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>45){livro.arrastou=true;d<0?livro.mais():livro.menos();setTimeout(()=>livro.arrastou=false,60)}});cx.addEventListener('pointercancel',()=>x0=null);
 matchMedia('(max-width:820px)').addEventListener('change',()=>{if(dg.open)(livro?.reabre||abreAlbum)()})}
