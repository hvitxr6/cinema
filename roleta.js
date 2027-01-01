// Roletas da home. Com login, as listas e os sorteios sao os mesmos para todo mundo; sem login, ficam so neste navegador.
const COR_R=[['#B3242F','#FFF0DA'],['#FFF0DA','#3A101C'],['#6E1822','#FFF0DA'],['#F0C56E','#3A101C']],FATIAS=24,MAXT=2000,ESPERA=4500,GIRO=5600;
const ERRO_R={permissao:'O dono ainda não liberou isso para você.',repetido:'Esse já está na roleta.',cheia:'Cabem 2.000 títulos em cada roleta.',girando:'Espera a roleta parar e tenta de novo.',poucos:'Põe pelo menos dois títulos.',nome:'Falta o nome.',muitas:'Cabem 20 roletas. Apaga uma antes.',ultima:'Precisa sobrar pelo menos uma roleta.',sumiu:'Essa roleta foi apagada.',ocupada:'Muita gente mexendo. Tenta de novo.',grande:'Essa lista é grande demais.'};
// Repetido fica com a primeira grafia
const unicos=l=>{const v=new Set();return l.filter(x=>!v.has(x.toLowerCase())&&v.add(x.toLowerCase()))};
// Uma linha por titulo. Tira marcador e numeracao ("- ", "1. ", "2) "), sem estragar "1917" nem "2001: Uma Odisseia"
const leLista=t=>unicos(String(t).split(/\r?\n/).map(l=>l.replace(/^\s*(?:[-*•–]\s+|\d{1,4}[.)]\s+)/,'').replace(/\s+/g,' ').trim().slice(0,60).trim()).filter(Boolean));
// O Bloco de Notas salva em mais de um formato; acerta os acentos em todos
const leTxt=b=>{const u=new Uint8Array(b);if(u[0]===0xFF&&u[1]===0xFE)return new TextDecoder('utf-16le').decode(b);if(u[0]===0xFE&&u[1]===0xFF)return new TextDecoder('utf-16be').decode(b);try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}};
function iniciaRoleta(){const q=i=>document.getElementById(i),E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},B=(x,c,f)=>{const b=E('button',c,x);b.type='button';b.onclick=f;return b};
 const cx=q('roleta');if(!cx)return;const calma=matchMedia('(prefers-reduced-motion: reduce)').matches,vistos=new Map();let est={rol:[],eu:{dono:true,gira:-1,poe:-1}},sel=sessionStorage.roletaSel||'',ang=0,rodando=false,junto=false,ult='',ver='',feita='',primeira=true;
 const pega=()=>{try{const a=JSON.parse(localStorage.roletas);if(a.length)return a}catch{}let v={};try{v=JSON.parse(localStorage.roleta)||{}}catch{}return [{id:'filmes',nome:'Filmes',temp:false,itens:v.itens||[],giro:null}]};
 // Palco: a roda vai para o centro, grande, e todo mundo gira no mesmo instante
 const pal=q('rPalco'),vaga=document.createComment('roda'),vagaR=document.createComment('resultado');let fechaP,mov=null,contaT;
 const voa=(de,volta)=>{const d=q('rDisco');if(calma||!d.animate||!de.width)return Promise.resolve();const a=d.getBoundingClientRect(),k=[{transform:`translate(${de.x+de.width/2-a.x-a.width/2}px,${de.y+de.height/2-a.y-a.height/2}px) scale(${de.width/a.width})`},{transform:'none'}];return d.animate(k,{duration:volta?450:650,easing:'cubic-bezier(.2,.8,.2,1)'}).finished.catch(()=>{})};
 const sobePalco=nome=>{clearTimeout(fechaP);q('rpN').textContent=nome;if(pal.open)return;const canto=NA_CABINE||!q('tela').hidden,foco=document.activeElement;pal.classList.toggle('canto',canto);(canto&&!NA_CABINE?q('tela'):document.body).append(pal);const d=q('rDisco'),de=d.querySelector('svg').getBoundingClientRect();cx.style.minHeight=cx.offsetHeight+'px';d.replaceWith(vaga);q('rRes').replaceWith(vagaR);q('rpD').append(d);q('rpR').append(q('rRes')||resEl);if(canto){pal.show();foco?.focus?.({preventScroll:true})}else{pal.showModal();voa(de)}};
 const resEl=q('rRes');
 const descePalco=()=>{clearTimeout(fechaP);if(!vaga.parentNode)return;const d=q('rDisco'),de=d.querySelector('svg').getBoundingClientRect();if(pal.open)pal.close();vaga.replaceWith(d);vagaR.replaceWith(resEl);cx.style.minHeight='';voa(de,true);mexe();if(rap&&!rodando){rap=null;mostra()}};
 pal.addEventListener('close',descePalco);q('rpX').onclick=()=>pal.close();pal.onclick=e=>{if(e.target===pal)pal.close()};
 // a volta depende so do relogio: quem chega no meio, ou muda a roda de lugar, continua do ponto certo
 const mexe=()=>{if(!mov)return;const gi=q('rGira'),t=(performance.now()-mov.t0-ESPERA)/1000;gi.style.transition='none';if(calma)return;gi.style.transform=`rotate(${mov.de}deg)`;gi.getBoundingClientRect();gi.style.transition=`transform ${GIRO/1000}s cubic-bezier(.12,.62,.08,1) ${(-t).toFixed(3)}s`;gi.style.transform=`rotate(${mov.ate}deg)`};
 const atual=()=>est.rol.find(r=>r.id===sel)||est.rol.find(r=>!r.temp)||est.rol[0]||{id:'',nome:'',itens:[],giro:null};
 const pt=(a,r)=>[(Math.sin(a)*r).toFixed(2),(-Math.cos(a)*r).toFixed(2)];
 const amostra=l=>l.length<=FATIAS?l:Array.from({length:FATIAS},(_,i)=>l[Math.floor(i*l.length/FATIAS)]);
 function desenha(itens){const n=itens.length,g=q('rGira');if(!n){g.innerHTML='<circle r="96" fill="#2A0E13"/>';return}
  const f=2*Math.PI/n;let s='';itens.forEach((t,i)=>{let c=i%4;if(n%4===1&&i===n-1&&n>1)c=2;const [fu,tx]=COR_R[c],a=i*f,b=a+f,[x1,y1]=pt(a,96),[x2,y2]=pt(b,96);
   s+=n===1?`<circle r="96" fill="${fu}"/>`:`<path d="M0 0L${x1} ${y1}A96 96 0 ${f>Math.PI?1:0} 1 ${x2} ${y2}Z" fill="${fu}"/>`;
   const mx=n>16?15:17,nome=t.length>mx?t.slice(0,mx-1).trim()+'…':t,tam=Math.min(11,Math.max(5.5,Math.min(f*52,118/nome.length)));
   s+=`<text transform="rotate(${((a+f/2)*180/Math.PI-90).toFixed(2)}) translate(91 0)" text-anchor="end" dominant-baseline="central" font-size="${tam.toFixed(1)}" font-weight="800" fill="${tx}">${nome.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</text>`});g.innerHTML=s}
 const conta=n=>n+(n===1?' título':' títulos'),vezes=n=>n===1?'1 vez':n+' vezes';
 function lista(){const r=atual(),eu=est.eu,l=q('rLista'),ch=r.id+eu.dono+r.itens.join('|');if(q('rDet').open&&ch!==feita){feita=ch;l.replaceChildren(...r.itens.map(t=>{const li=E('li','',t);if(eu.dono){const b=B('Tirar','',()=>faz({op:'tira',nome:t}));b.setAttribute('aria-label','Tirar '+t);li.append(b)}return li}))}
  const s=q('rQual');s.replaceChildren(...est.rol.map(x=>{const o=E('option','',x.temp?x.nome+' (temporária)':x.nome);o.value=x.id;return o}));s.value=r.id;s.disabled=rodando;
  q('rGirar').disabled=rodando||r.itens.length<2||!eu.gira;q('rForm').hidden=!eu.poe;q('rEditar').hidden=!eu.dono;q('rConta').textContent=r.itens.length?conta(r.itens.length):'Vazia';
  const p=[];if(!eu.dono){if(!eu.gira&&!eu.poe)p.push('O dono escolhe quem gira e quem põe filme.');else{p.push(eu.gira<0?'Você pode girar à vontade':eu.gira?'Você pode girar '+vezes(eu.gira):'Você não pode girar agora');p.push(eu.poe<0?'e pôr quantos filmes quiser.':eu.poe?'e pôr '+(eu.poe===1?'1 filme.':eu.poe+' filmes.'):'e não pode pôr filme.')}}
  q('rTodos').textContent=r.itens.length>FATIAS?'Todos os '+r.itens.length+' concorrem. A roda mostra '+FATIAS+'.':'';q('rJunto').textContent=(junto?'Todo mundo vê a mesma roleta.':'Entra com o Discord para girar junto com a galera.');q('rPode').textContent=p.join(' ')}
 let rap=null;function resultado(r){const g=r.giro,x=resEl;x.replaceChildren();if(!g)return;x.append(E('small','',g.por?g.por+' girou e deu':'Deu'),E('strong','',g.ganhou));if(!est.eu.dono)return;const a=E('div','rAcao');if(r.rapida){a.append(B('Girar de novo','',()=>rapida()),B('Mudar','',()=>{pal.close();abreEd();aba('r')}));x.append(a);return}
  if(r.itens.includes(g.ganhou))a.append(B('Tirar da roleta','',()=>faz({op:'tira',nome:g.ganhou})));
  if(r.temp)a.append(B('Encerrar temporária','',()=>faz({op:'apaga'})));else a.append(B('É franquia? Abrir roleta','',()=>{if(pal.open)pal.close();abreEd();aba('r');q('rpF').value=g.ganhou.slice(0,30);q('rpL').value='';q('rpQ').focus()}));x.append(a)}
 function mostra(){const r=atual(),gi=q('rGira');sel=r.id;if(r.giro){roda(r,false);return}desenha(amostra(r.itens));ang=0;gi.style.transition='none';gi.style.transform='rotate(0deg)';resultado(r);lista()}
 function roda(r,anima){const g=r.giro;vistos.set(r.id,g.id);const n=g.itens.length,i=g.itens.indexOf(g.ganhou),f=360/n;desenha(g.itens);
  // para no meio do pedaco, com uma folga que e a mesma para todos
  const folga=((parseInt(g.id.slice(-4),36)%1000)/1000-.5)*f*.7,alvo=(360-(i*f+f/2+folga))%360,gi=q('rGira');
  if(!anima){gi.style.transition='none';ang=alvo;gi.style.transform=`rotate(${ang}deg)`;resultado(r);lista();return}
  rodando=true;sobePalco(r.nome);lista();const de=ang%360;ang=360*7+alvo;mov={de,ate:ang,t0:performance.now()-g.ha};mexe();const quem=g.por?g.por+' vai girar':'Vai girar';
  const diz=()=>{const f=Math.ceil((ESPERA-(performance.now()-mov.t0))/1000);if(f>0)resEl.replaceChildren(E('small','',quem),E('strong','rpF',f));else{clearInterval(contaT);resEl.replaceChildren(E('small','',g.por?g.por+' está girando':'Girando'));cx.classList.add('rodando');pal.classList.add('rodando')}};clearInterval(contaT);contaT=setInterval(diz,150);diz();
  setTimeout(()=>{clearInterval(contaT);if(calma)gi.style.transform=`rotate(${ang}deg)`;mov=null;rodando=false;cx.classList.remove('rodando');pal.classList.remove('rodando');resultado(r.rapida?r:atual());lista();fechaP=setTimeout(()=>{if(pal.open)pal.close()},pal.classList.contains('canto')?7000:12000);if(q('rDisco').animate)q('rDisco').animate([{transform:'scale(1)'},{transform:'scale(1.045)'},{transform:'scale(1)'}],{duration:420,easing:'ease-out'})},Math.max(0,ESPERA+GIRO+150-g.ha))}
 function chegou(d){if(d.mesmo||rodando)return;const antes=new Set(est.rol.map(r=>r.id)),era=primeira;primeira=false;est=d;ver=d.v||'';
  // giro novo ou temporaria nova puxa todo mundo para a mesma roleta
  let gira=null;for(const r of d.rol)if(r.giro&&vistos.get(r.id)!==r.giro.id){vistos.set(r.id,r.giro.id);if(r.giro.ha<ESPERA+GIRO-600&&(!gira||r.giro.ha<gira.giro.ha))gira=r}
  // a rapida nao e de lista nenhuma: gira e some
  const rp=d.rapida;if(rp&&vistos.get('*')!==rp.id){vistos.set('*',rp.id);if(rp.ha<ESPERA+GIRO-600){rap={id:'*',nome:rp.nome||'Roleta temporária',rapida:true,itens:rp.itens,giro:rp};if(q('rEd').open)q('rEd').close();roda(rap,true);return}}
  const t=!era&&d.rol.find(r=>r.temp&&!antes.has(r.id));if(gira)sel=gira.id;else if(t)sel=t.id;
  const r=atual(),c=JSON.stringify([r.id,r.itens,r.giro&&r.giro.id]);if(gira)roda(r,true);else if(c!==ult)mostra();else lista();ult=c;if(q('rEd').open)pintaEd()}
 // sem login: mesmas regras, so que aqui
 function local(o){const rol=pega(),r=rol.find(x=>x.id===o.id),tem=(l,n)=>l.some(x=>x.toLowerCase()===n.toLowerCase());let erro='',ha=1e9;
  if(o.op==='rapida'){const n=o.itens.length,s=()=>crypto.getRandomValues(new Uint32Array(1))[0]%n,w=s();let f=o.itens;if(n>FATIAS){const c=new Set([w]);while(c.size<FATIAS)c.add(s());f=[...c].sort((a,b)=>a-b).map(i=>o.itens[i])}return {rol:rol.map(x=>({...x,giro:x.giro&&{...x.giro,ha:1e9}})),eu:{dono:true,gira:-1,poe:-1},erro:n<2?'poucos':'',rapida:n<2?null:{id:Date.now().toString(36)+'0000',nome:o.nome,ganhou:o.itens[w],itens:f,por:'',ha:ESPERA-900}}}
  if(o.op==='nova')rol.unshift({id:Date.now().toString(36),nome:o.nome.slice(0,30),temp:!!o.temp,itens:o.poe.slice(0,MAXT),giro:null});else if(!r)erro='sumiu';
  else if(o.op==='poe'){if(tem(r.itens,o.nome))erro='repetido';else if(r.itens.length>=MAXT)erro='cheia';else r.itens.push(o.nome)}else if(o.op==='tira')r.itens=r.itens.filter(x=>x!==o.nome);
  else if(o.op==='apaga'){if(rol.length<2)erro='ultima';else rol.splice(rol.indexOf(r),1)}
  else if(o.op==='lista'){r.itens=r.itens.filter(x=>!tem(o.tira,x));for(const x of o.poe)if(!tem(r.itens,x))r.itens.push(x);r.itens=r.itens.slice(0,MAXT);if(o.nome)r.nome=o.nome.slice(0,30)}
  else if(o.op==='gira'){const n=r.itens.length,s=()=>crypto.getRandomValues(new Uint32Array(1))[0]%n,g=s();let f=r.itens;if(n>FATIAS){const c=new Set([g]);while(c.size<FATIAS)c.add(s());f=[...c].sort((a,b)=>a-b).map(i=>r.itens[i])}r.giro={id:Date.now().toString(36)+'0000',ganhou:r.itens[g],itens:f,de:n,por:''};ha=ESPERA-900}
  localStorage.roletas=JSON.stringify(rol);return {rol:rol.map(x=>({...x,giro:x.giro&&{...x.giro,ha:x===r?ha:1e9}})),eu:{dono:true,gira:-1,poe:-1},erro}}
 async function faz(o){if(rodando)return 'girando';q('rErro').textContent='';let d;try{d=junto?await api('roletas',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:atual().id,...o})}):local({id:atual().id,...o})}catch{q('rErro').textContent=q('eErro').textContent='Não deu agora. Tenta de novo.';return 'falhou'}
  chegou(d);if(d.erro)q('rErro').textContent=q('eErro').textContent=ERRO_R[d.erro]||'Não deu agora. Tenta de novo.';return d.erro||''}
 q('rForm').onsubmit=async e=>{e.preventDefault();const t=q('rNome').value.replace(/\s+/g,' ').trim().slice(0,60);if(t&&!await faz({op:'poe',nome:t}))q('rNome').value=''};
 q('rDet').addEventListener('toggle',()=>lista());
 q('rGirar').onclick=()=>{q('rGirar').disabled=true;faz({op:'gira'}).then(()=>{if(!rodando)lista()})};
 q('rQual').onchange=e=>{sel=sessionStorage.roletaSel=e.target.value;q('rErro').textContent='';mostra();const r=atual();ult=JSON.stringify([r.id,r.itens,r.giro&&r.giro.id])};
 // ---- janela do dono
 let ed=null; // {id ou null, temp, base: como a lista estava ao abrir}
 const abreEd=()=>{q('eErro').textContent='';q('eOk').textContent='';if(!q('rEd').open)q('rEd').showModal();aba(false);edita(atual().id)};
 const aba=g=>{const r=g==='r',m=g===true;q('eListas').hidden=r||m;q('eRap').hidden=!r;q('eGente').hidden=!m;q('eAbaL').setAttribute('aria-pressed',!r&&!m);q('eAbaR').setAttribute('aria-pressed',r);q('eAbaG').setAttribute('aria-pressed',m)};
 // temporaria: so vive nesta janela, nada vai para as listas
 const rapida=async()=>{const l=leLista(q('rpL').value.replace(/^\s*(\d+)\s*$/gm,'$1'));q('rpE').textContent='';if(l.length<2){q('rpE').textContent='Põe pelo menos dois, ou preenche com números.';return}if(l.length>200){q('rpE').textContent='Cabem 200 na temporária.';return}q('rpOk').disabled=true;const e=await faz({op:'rapida',nome:q('rpF').value.replace(/\s+/g,' ').trim(),itens:l});q('rpOk').disabled=false;if(e)q('rpE').textContent=e==='falhou'?'Não deu agora. Tenta de novo.':ERRO_R[e]||'Não deu agora. Tenta de novo.'};
 q('eRap').onsubmit=e=>{e.preventDefault();rapida()};q('rpP').onclick=()=>{const n=Math.max(2,Math.min(200,Math.trunc(+q('rpQ').value)||0)),f=q('rpF').value.trim();q('rpQ').value=n;q('rpL').value=Array.from({length:n},(_,i)=>(f?f+' ':'')+(i+1)).join('\n');q('rpE').textContent=''};q('eAbaR').onclick=()=>aba('r');
 const contaEd=()=>{const n=leLista(q('eTexto').value).length;q('eConta').textContent=conta(n)+(n>MAXT?'. Cabem 2.000':'');q('eSalva').disabled=n>MAXT};
 const poeEd=(id,temp,nome,itens)=>{ed={id,temp,base:itens};q('eNome').value=nome;q('eTexto').value=itens.join('\n');q('eTemp').checked=temp;q('eTempL').hidden=!!id;q('eApaga').hidden=!id;solta();q('eSalva').textContent=id?'Salvar':'Criar roleta';q('eErro').textContent='';q('eOk').textContent='';contaEd();pintaEd()};
 const edita=id=>{const r=est.rol.find(x=>x.id===id);if(r)poeEd(r.id,r.temp,r.nome,[...r.itens])};
 const nova=(temp,nome='')=>{poeEd(null,temp,nome,[]);(nome?q('eTexto'):q('eNome')).focus()};
 const solta=()=>{delete q('eApaga').dataset.c;q('eApaga').textContent='Apagar roleta'};
 const NIV=[[0,'Não'],[1,'1 vez'],[2,'2 vezes'],[3,'3 vezes'],[5,'5 vezes'],[10,'10 vezes'],[-1,'Sem limite']];let gAntes='';
 function pintaEd(){const l=q('eQuais');l.replaceChildren(...est.rol.map(r=>{const b=B(r.nome,'',()=>edita(r.id));b.append(E('small','',(r.temp?'Temporária, ':'')+conta(r.itens.length)));b.setAttribute('aria-pressed',ed?.id===r.id);return b}),B('Nova roleta','mais',()=>nova(false)));
  q('eAbaG').hidden=!junto;const gj=JSON.stringify(est.gente);if(!junto||gj===gAntes||q('eGente').contains(document.activeElement)&&document.activeElement.tagName==='SELECT'&&!mexeu)return;mexeu=false;gAntes=gj;
  const t=q('eTab');t.replaceChildren();if(!est.gente?.length){t.append(E('p','','Ainda não tem ninguém. Quem entrar no site com o Discord aparece aqui.'));return}
  for(const p of est.gente){const li=E('div','eP');li.append(E('b','',p.nome));const s={},salva=async()=>{mexeu=true;q('eErro2').textContent='';if(await faz({op:'passe',pessoa:p.id,gira:+s.gira.value,poe:+s.poe.value,cabine:+xc.value}))q('eErro2').textContent='Não salvou. Tenta de novo.'};for(const [k,n] of [['gira','Girar'],['poe','Pôr filme']]){const la=E('label','',n),x=E('select');for(const [v,tx] of NIV.some(z=>z[0]===p[k])?NIV:[...NIV.slice(0,-1),[p[k],vezes(p[k])],NIV.at(-1)].sort((a,b)=>(a[0]<0)-(b[0]<0)||a[0]-b[0])){const o=E('option','',tx);o.value=v;x.append(o)}x.value=p[k];s[k]=x;x.onchange=salva;la.append(x);li.append(la)}const lc=E('label','','Cabine'),xc=E('select');for(const [v,tx] of [[0,'Não'],[1,'Pode transmitir']]){const o=E('option','',tx);o.value=v;xc.append(o)}xc.value=p.cabine?1:0;xc.onchange=salva;lc.append(xc);li.append(lc);t.append(li)}}
 let mexeu=false;
 q('rEditar').onclick=abreEd;q('eFecha').onclick=()=>q('rEd').close();q('eAbaL').onclick=()=>aba(false);q('eAbaG').onclick=()=>aba(true);q('eTexto').oninput=()=>{q('eOk').textContent='';contaEd()};
 const txt=async f=>{if(!f)return;if(f.size>500000){q('eErro').textContent=ERRO_R.grande;return}const novo=leLista(leTxt(await f.arrayBuffer())),a=leLista(q('eTexto').value),j=leLista([...a,...novo].join('\n'));q('eTexto').value=j.join('\n');contaEd();q('eErro').textContent='';q('eOk').textContent=(j.length-a.length)+' novos do arquivo. Confere e salva.'};
 q('eTxt').onclick=()=>q('eArq').click();q('eArq').onchange=e=>{txt(e.target.files[0]);e.target.value=''};q('eTexto').ondragover=e=>e.preventDefault();q('eTexto').ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();txt(e.dataTransfer.files[0])}};
 q('eForm').onsubmit=async e=>{e.preventDefault();const nome=q('eNome').value.replace(/\s+/g,' ').trim(),l=leLista(q('eTexto').value);q('eErro').textContent='';if(!nome){q('eErro').textContent='Dá um nome para a roleta.';q('eNome').focus();return}q('eSalva').disabled=true;
  if(!ed.id){const antes=new Set(est.rol.map(r=>r.id)),er=await faz({op:'nova',nome,temp:q('eTemp').checked,poe:l}),n=est.rol.find(r=>!antes.has(r.id));if(!er&&n){sel=sessionStorage.roletaSel=n.id;mostra();if(n.temp&&n.itens.length>1)q('rEd').close();else{edita(n.id);q('eOk').textContent='Roleta criada.'}}}
  else{const k=x=>x.toLowerCase(),fica=new Set(l.map(k)),era=new Set(ed.base.map(k)),id=ed.id;if(!await faz({op:'lista',id,nome,poe:l.filter(x=>!era.has(k(x))),tira:ed.base.filter(x=>!fica.has(k(x)))})){edita(id);q('eOk').textContent='Salvo.'}}contaEd()};
 q('eApaga').onclick=async()=>{const b=q('eApaga');if(!b.dataset.c){b.dataset.c=1;b.textContent='Apagar mesmo?';setTimeout(solta,4000);return}solta();if(!await faz({op:'apaga',id:ed.id}))edita(atual().id)};
 const olha=async()=>{if(!junto||rodando||document.hidden)return;try{chegou(await api('roletas?v='+ver))}catch{}q('roleta').dataset.pronta='1'};
 document.addEventListener('conta',async()=>{junto=true;primeira=true;vistos.clear();await olha();setInterval(olha,3500)});document.addEventListener('visibilitychange',olha);
 est.rol=pega();est.rol.forEach(r=>{if(r.giro)vistos.set(r.id,r.giro.id)});mostra();const r0=atual();ult=JSON.stringify([r0.id,r0.itens,r0.giro&&r0.giro.id]);primeira=false;cx.hidden=NA_CABINE}
