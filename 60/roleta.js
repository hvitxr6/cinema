// Roleta da home. Com login, a lista e o sorteio sao os mesmos para todo mundo; sem login, fica so neste navegador.
const COR_R=[['#B3242F','#FFF0DA'],['#FFF0DA','#3A101C'],['#6E1822','#FFF0DA'],['#F0C56E','#3A101C']];
function iniciaRoleta(){const q=i=>document.getElementById(i),E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 const cx=q('roleta');if(!cx)return;const calma=matchMedia('(prefers-reduced-motion: reduce)').matches;let est={itens:[],giro:null},visto='',ang=0,rodando=false,junto=false;
 const pega=()=>{try{return JSON.parse(localStorage.roleta)}catch{return null}};est=pega()||est;
 const pt=(a,r)=>[(Math.sin(a)*r).toFixed(2),(-Math.cos(a)*r).toFixed(2)];
 function desenha(itens){const n=itens.length,g=q('rGira');if(!n){g.innerHTML='<circle r="96" fill="#2A0E13"/>';return}
  const f=2*Math.PI/n;let s='';itens.forEach((t,i)=>{let c=i%4;if(n%4===1&&i===n-1&&n>1)c=2;const [fu,tx]=COR_R[c],a=i*f,b=a+f,[x1,y1]=pt(a,96),[x2,y2]=pt(b,96);
   s+=n===1?`<circle r="96" fill="${fu}"/>`:`<path d="M0 0L${x1} ${y1}A96 96 0 ${f>Math.PI?1:0} 1 ${x2} ${y2}Z" fill="${fu}"/>`;
   const mx=n>16?15:17,nome=t.length>mx?t.slice(0,mx-1).trim()+'…':t,tam=Math.min(11,Math.max(5.5,Math.min(f*52,118/nome.length)));
   s+=`<text transform="rotate(${((a+f/2)*180/Math.PI-90).toFixed(2)}) translate(91 0)" text-anchor="end" dominant-baseline="central" font-size="${tam.toFixed(1)}" font-weight="800" fill="${tx}">${nome.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</text>`});g.innerHTML=s}
 function lista(){const l=q('rLista');l.replaceChildren();for(const t of est.itens){const li=E('li','',t),b=E('button','','Tirar');b.type='button';b.setAttribute('aria-label','Tirar '+t);b.disabled=rodando;b.onclick=()=>faz({op:'tira',nome:t});li.append(b);l.append(li)}
  q('rGirar').disabled=rodando||est.itens.length<2;q('rConta').textContent=est.itens.length?est.itens.length+(est.itens.length===1?' filme':' filmes'):'Põe pelo menos dois filmes'}
 function resultado(g){const r=q('rRes');r.replaceChildren();if(!g)return;r.append(E('small','',g.por?g.por+' girou e deu':'Deu'),E('strong','',g.ganhou));if(est.itens.includes(g.ganhou)){const b=E('button','s','Tirar da roleta');b.type='button';b.onclick=()=>faz({op:'tira',nome:g.ganhou});r.append(b)}}
 function roda(g,anima){visto=g.id;const n=g.itens.length,i=g.itens.indexOf(g.ganhou),f=360/n;desenha(g.itens);
  // para no meio do pedaco, com uma folga que e a mesma para todos
  const folga=((parseInt(g.id.slice(-4),36)%1000)/1000-.5)*f*.7,alvo=(360-(i*f+f/2+folga))%360,gi=q('rGira');
  if(!anima||calma){gi.style.transition='none';ang=alvo;gi.style.transform=`rotate(${ang}deg)`;resultado(g);return Promise.resolve()}
  rodando=true;lista();q('rRes').replaceChildren(E('small','',g.por?g.por+' está girando':'Girando'));const base=Math.ceil(ang/360)*360;gi.getBoundingClientRect();ang=base+360*6+alvo;gi.style.transition='transform 5.6s cubic-bezier(.12,.62,.08,1)';gi.style.transform=`rotate(${ang}deg)`;q('roleta').classList.add('rodando');
  return new Promise(r=>setTimeout(()=>{rodando=false;q('roleta').classList.remove('rodando');resultado(g);lista();if(q('rDisco').animate)q('rDisco').animate([{transform:'scale(1)'},{transform:'scale(1.045)'},{transform:'scale(1)'}],{duration:420,easing:'ease-out'});r()},5750))}
 function chegou(d){if(rodando)return;const mudou=JSON.stringify(d.itens)!==JSON.stringify(est.itens);est=d;const g=d.giro;if(g&&g.id!==visto){const novo=visto!==''||g.ha<15000;return roda(g,novo&&g.ha<15000).then(()=>{if(JSON.stringify(est.itens)!==JSON.stringify(g.itens)){}lista()})}if(mudou){desenha(est.itens);ang=0;const gi=q('rGira');gi.style.transition='none';gi.style.transform='rotate(0deg)'}lista();if(!g)resultado(null);else if(mudou)resultado(est.itens.includes(g.ganhou)?g:{...g})}
 // sem login: mesmas regras, so que aqui
 function local(o){const d={itens:[...est.itens],giro:est.giro};if(o.op==='poe'&&!d.itens.some(x=>x.toLowerCase()===o.nome.toLowerCase())&&d.itens.length<24)d.itens.push(o.nome);if(o.op==='tira')d.itens=d.itens.filter(x=>x!==o.nome);if(o.op==='gira')d.giro={id:Date.now().toString(36),ganhou:d.itens[crypto.getRandomValues(new Uint32Array(1))[0]%d.itens.length],itens:d.itens,por:''};localStorage.roleta=JSON.stringify(d);return {...d,giro:d.giro&&{...d.giro,ha:o.op==='gira'?0:1e9}}}
 async function faz(o){if(rodando)return;q('rErro').textContent='';try{chegou(junto?await api('roleta',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o)}):local(o))}catch(e){q('rErro').textContent='Não deu agora. Tenta de novo.'}}
 q('rForm').onsubmit=e=>{e.preventDefault();const t=q('rNome').value.replace(/\s+/g,' ').trim().slice(0,40);if(!t)return;if(est.itens.length>=24){q('rErro').textContent='Cabem 24 filmes na roleta.';return}if(est.itens.some(x=>x.toLowerCase()===t.toLowerCase())){q('rErro').textContent='Esse já está na roleta.';return}q('rNome').value='';faz({op:'poe',nome:t})};
 q('rGirar').onclick=()=>faz({op:'gira'});
 const olha=async()=>{if(!junto||rodando||document.hidden||!cx.offsetParent)return;try{chegou(await api('roleta'))}catch{}};
 document.addEventListener('conta',async()=>{junto=true;q('rJunto').textContent='Todo mundo vê a mesma roleta.';visto='';await olha();setInterval(olha,5000)});document.addEventListener('visibilitychange',olha);
 visto=est.giro?.id||'';desenha(est.itens);if(est.giro)roda(est.giro,false);lista();cx.hidden=false}
