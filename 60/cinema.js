const S60=true;const _el={},$=i=>_el[i]||(_el[i]=document.getElementById(i)); // guarda a referencia: na janelinha o elemento muda de documento
const pcs=new Set(),PC=window.RTCPeerConnection;window.RTCPeerConnection=class extends PC{constructor(...a){super(...a);pcs.add(this)}};
// Som em estéreo e com boa qualidade (o padrão do navegador é voz, em mono)
for(const m of ['createOffer','createAnswer']){const o=RTCPeerConnection.prototype[m];RTCPeerConnection.prototype[m]=async function(...a){const d=await o.apply(this,a);
 const pt=(d.sdp.match(/a=rtpmap:(\d+) opus\/48000/i)||[])[1];if(!pt)return d;
 const sdp=d.sdp.replace(new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`),(t,p)=>/stereo=1/.test(p)?t:`a=fmtp:${pt} ${p};stereo=1;sprop-stereo=1;maxaveragebitrate=192000`);return {type:d.type,sdp}}}

// Nunca encolher a imagem: se faltar internet ou processador, perde quadros, nao nitidez
const REDUZ={8000:1,5000:1.2,3500:1.5,1500:1.5,3400:1.5}; // 3400 = modo antigo, a saida de emergencia
// quem recebe do jeito antigo (Firefox, iPhone) tem um video comprimido so para ele: 720p basta e nao pesa no PC
const UMSO=!!(self.MediaStreamTrackProcessor&&self.VideoEncoder),redN=()=>{const r=REDUZ[localStorage.q]||1.5;return UMSO?Math.max(r,1.5):r},taxaN=()=>UMSO?Math.min(4500,+localStorage.q||3500):+localStorage.q||3500;
const FPS=()=>{const n=+localStorage[S60?'fps60':'fps'];return [24,30,48,60].includes(n)?n:S60?60:30};
async function firme(pc){if(pc.nuvem)return;const reduz=redN();for(const s of pc.getSenders()){if(dono&&s.track?.kind==='audio'){const p=s.getParameters(),on=!pc.naNuvem;if(p.encodings?.length&&p.encodings[0].active!==on){p.encodings[0].active=on;try{await s.setParameters(p)}catch{}}continue}if(s.track?.kind!=='video')continue;const p=s.getParameters();if(!p.encodings?.length)continue;p.degradationPreference='maintain-resolution';p.encodings[0].scaleResolutionDownBy=reduz;p.encodings[0].maxFramerate=dono?FPS():60;if(dono)p.encodings[0].maxBitrate=taxaN()*1000;p.encodings[0].active=!!pc.entrou&&!pc.unico&&!pc.naNuvem;try{await s.setParameters(p)}catch(e){console.error('params '+e.message)}}}
// Comeca ja com boa taxa, em vez de subir devagar
const _rem=PC.prototype.setRemoteDescription;PC.prototype.setRemoteDescription=function(d,...a){if(d?.type==='answer'&&d.sdp){const v=(d.sdp.match(/m=video \d+ \S+ (\d+)/)||[])[1];if(v){const x='x-google-start-bitrate='+(this.nuvem?6000:2500),f=new RegExp(`a=fmtp:${v} ([^\\r\\n]*)`);let sdp=d.sdp;sdp=f.test(sdp)?sdp.replace(f,`a=fmtp:${v} $1;${x}`):sdp.replace(new RegExp(`(a=rtpmap:${v} [^\\r\\n]*\\r\\n)`),`$1a=fmtp:${v} ${x}\r\n`);d={type:d.type,sdp}}}return _rem.call(this,d,...a)};
const _loc=PC.prototype.setLocalDescription;PC.prototype.setLocalDescription=async function(...a){const r=await _loc.apply(this,a);await firme(this);return r};

const dono=new URLSearchParams(location.search).has('transmitir')||/\/cabine$/.test(location.pathname),RAIZ=location.origin+location.pathname.replace(/cabine$/,'');
let sala=(location.hash.slice(1)||sessionStorage.sala||'').replace(/\W/g,'');
if(dono&&sala.length<12){sala=localStorage.sala||[...crypto.getRandomValues(new Uint8Array(12))].map(b=>(b%36).toString(36)).join('');localStorage.sala=sala;if(!/cabine$/.test(location.pathname))history.replaceState(null,'','#'+sala)}
const novo=()=>new VDONinjaSDK({password:sala,salt:'cinema',autoRecover:true,autoRelay:true,maxReconnectAttempts:50});
const ID='filme60_'+sala,ROOM='cinema60_'+sala; // o 2 deixa de fora as cabines antigas (ate a versao 8)

const cria=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const figura=(p,cls='i')=>{const e=cria('div',cls);e.innerHTML=boneco(p);return e};
function linha(m){if(m.aviso)return cria('div','m av',String(m.aviso).slice(0,120));const p=limpaPessoa(m.p),l=cria('div','m');l.append(figura(p));const d=cria('div');d.append(cria('strong','',p.n),document.createTextNode(String(m.txt).slice(0,160)));l.append(d);return l}
function escreve(cx,m){const fim=cx.scrollHeight-cx.scrollTop-cx.clientHeight<60;cx.append(linha(m));while(cx.children.length>150)cx.firstChild.remove();if(fim)cx.scrollTop=cx.scrollHeight}
const relo=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')},emMin=s=>{const m=Math.floor(s/60);return m<60?m+' min':Math.floor(m/60)+'h'+String(m%60).padStart(2,'0')};
function plim(ctx){[660,880].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.16;o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.32)})}

// Versao: se o navegador guardou uma pagina antiga, abre a nova sozinho (uma vez por versao, para nunca ficar em volta)
const VERSAO=63;
async function versaoNova(){try{const r=await fetch('versao.txt?'+Date.now(),{cache:'no-store'});const n=r.ok?parseInt(await r.text()):0;return n>VERSAO?n:0}catch{return 0}}
function renova(n){if(sessionStorage.renovou===String(n))return false;sessionStorage.renovou=n;const u=new URL(location.href);u.searchParams.set('v',n);location.replace(u);return true}
versaoNova().then(n=>n&&!window.ocupado&&renova(n));

// Saguao: programacao ao lado da tela
const TZ='America/Sao_Paulo',fmt=(o,d)=>new Intl.DateTimeFormat('pt-BR',{timeZone:TZ,...o}).format(d);
const quandoE=d=>{const k=x=>fmt({year:'numeric',month:'2-digit',day:'2-digit'},x),h=fmt({hour:'2-digit',minute:'2-digit'},d).replace(':','h').replace(/h00$/,'h'),dia=k(d)===k(new Date())?'Hoje':k(d)===k(new Date(Date.now()+864e5))?'Amanhã':fmt({weekday:'short'},d).replace('.','').replace(/^./,c=>c.toUpperCase());return {dia,h,data:fmt({day:'2-digit',month:'2-digit'},d)}};
// some da lista quatro horas depois de comecar
const programa=()=>PROGRAMACAO.map(p=>({...p,d:p.quando?new Date(p.quando):null})).filter(p=>!p.d||p.d.getTime()+144e5>Date.now()).sort((a,b)=>(a.d||9e15)-(b.d||9e15));
function pintaProg(){const l=$('progL');l.replaceChildren();for(const p of programa()){const li=cria('li'),b=cria('button','pc'),im=cria('span','pcI'),t=cria('time'),d=cria('span','pcD'),r=cria('span','pcR'),e=typeof epsDe==='function'&&epsDe(p.titulo+', '+p.info);b.type='button';b.style.setProperty('--c',p.cor);b.dataset.id=p.id||'';b.setAttribute('aria-haspopup','dialog');if(p.id)b.onclick=()=>self.abreSobre?.(p.id);
 // com flyer, o rosto do filme; sem flyer, a arte do ingresso daquele tema
 if(p.flyer)im.style.backgroundImage=`url("${encodeURI(p.flyer.replace(/^\/flyers\//,'/flyers/card/'))}"),url("${encodeURI(p.flyer)}")`;else{const k=INGRESSOS[temaDe(p.titulo)];im.classList.add('arte');im.innerHTML=unico(`<svg viewBox="340 20 314 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${k.arte}</svg>`);b.style.setProperty('--f',k.f)}
 if(p.d){const q=quandoE(p.d);t.dateTime=p.quando;if(q.dia.length>4)t.classList.add('pcL');t.append(q.dia,cria('span','',q.data),cria('b','pcH',q.h))}else t.append('Em breve');
 const tipo=e?'Ep. '+e.eps.join(' e '):p.info.split(/[,:]/)[0].trim();r.prepend(...[tipo&&cria('b','',tipo),p.dura&&cria('span','',p.dura)].filter(Boolean));d.append(cria('strong','',p.titulo),r);self.extraProg?.(p,d);b.append(im,t,d);li.append(b);l.append(li)}}

if(dono)cabine();else if(sala.length<12){$('saguao').hidden=false;document.body.classList.add('nosaguao');pintaProg();$('tLinha').textContent='Sessão só para o nosso servidor';$('tDetalhe').textContent='Entra com o Discord para sentar no sofá.';const x=cria('div');x.innerHTML=unico($('tpip').innerHTML);$('fila').append(x.firstElementChild)}else plateia();

function cabine(){
 for(const [k,t] of Object.entries(TEMAS))$('tema').append(new Option(t.nome,k));$('tema').value=localStorage.tema??TEMA_ATUAL;
 $('espera').hidden=true;$('roleta').hidden=true;document.body.append($('roleta'));$('saguao').remove();$('lobby').remove();$('dono').hidden=false;
 // logado, o link da galera e so o endereco; sem login, precisa do codigo
 const link=()=>{const x=$('tema').value===TEMA_ATUAL?'':'?tema='+($('tema').value||'nenhum');$('link').value=RAIZ+x+(CONTA.eu?'':'#'+sala)};link();document.addEventListener('conta',link);document.addEventListener('semconta',()=>$('entraC').hidden=false);
 // com filme passando abre em outra aba, para nao derrubar a sessao
 $('casaC').onclick=()=>{if(filme)window.open(RAIZ,'_blank');else location.href=RAIZ};
 // So uma cabine por navegador: a que abrir por ultimo assume
 const canal=new BroadcastChannel('cabine60_'+sala),minha=crypto.randomUUID();canal.onmessage=async e=>{if(e.data===minha)return;await parar();await vdo?.disconnect();vdo=null;delete $('dono').dataset.no;$('comecar').disabled=true;aviso('Você abriu a cabine em outra aba, e ela assumiu a sala. Pode fechar esta.')};canal.postMessage(minha);
 const ac=new AudioContext(),pessoas=new Map(),fora=new Set(),ritmo=new Map();let vdo,filme=null,pausado=false,mudoV,mudoA;
 const aviso=t=>{$('aviso').textContent=t||'';$('aviso').hidden=!t};
 const manda=(d,para)=>{try{vdo?.sendData({cinema:1,...d},para)}catch{}};
 let eu;try{eu=JSON.parse(localStorage.dono)}catch{}eu=limpaPessoa(eu||{n:'Cabine',b:6,c:0});
 // quem projeta tambem senta no sofa, sempre primeiro
 const lista=()=>[{n:eu.n,b:eu.b,c:eu.c,k:0},...[...pessoas.values()].map(p=>({n:p.n,b:p.b,c:p.c,k:p.k}))];
 let conta=0;const foto=(p,para)=>p.f&&manda({t:'foto',cb:minha.slice(0,8),k:p.k,f:p.f},para);
 // Cada especial e de uma pessoa so; foto propria nao ocupa personagem
 const ocupados=()=>[...pessoas.values()].filter(p=>p.b>=BASE&&!p.f).map(p=>p.b).concat(eu.b>=BASE?[eu.b]:[]);
 function meu(){eu.b=daVez(eu.b,$('tema').value);if(CONTA.pronta&&!soMeu(eu.b,CONTA.eu?.cod))eu.b%=BASE;const s=$('meuB');s.replaceChildren();BONECOS.forEach(([n],i)=>{if(daVez(i,$('tema').value)===i&&soMeu(i,CONTA.eu?.cod))s.append(new Option(n,i))});s.value=eu.b;$('meuN').value=eu.n;$('meu').innerHTML=boneco(eu);localStorage.dono=JSON.stringify(eu)}
 // a cor vem do bonequinho da conta; nome e boneco tambem, se ainda nao mexeu aqui
 const daConta=()=>{const a=CONTA.eu,k=a?.boneco;if(!a)return;if(eu.n==='Cabine'){eu=limpaPessoa({...eu,n:a.nome});if(k&&eu.b<BASE)eu.b=k.b%BASE}if(k)eu.c=k.c%CORES.length;meu();estado()};document.addEventListener('conta',daConta);
 $('meuB').onchange=()=>{eu.b=+$('meuB').value;meu();estado()};$('meuN').onchange=()=>{eu=limpaPessoa({...eu,n:$('meuN').value||'Cabine'});meu();estado()};

 // Um video so: comprime uma vez e manda a mesma copia para cada um que souber receber.
 // Cada pessoa fica na alta (0) ou na leve (1), conforme a internet dela, sem mexer na das outras
 const motor=UMSO?new Worker('motor.js?v='+VERSAO):null,canais=new Map(),TLEVE=2.2e6,TAXA={8000:10e6,5000:7e6,3500:5e6,1500:2e6,3400:5e6};let mErros=0,mVolta=0,modo='',totF=0,antF=0,env=0,leve=false,ctl=0;
 const ajuste=()=>({taxa:TAXA[$('q').value],redz:REDUZ[$('q').value],fps:FPS()}),chave=cam=>motor?.postMessage({key:cam}),fila=c=>c.ch.bufferedAmount*8000/(c.cam?TLEVE:TAXA[$('q').value]);
 const desce=(c,m)=>{if(c.cam===1||c.quer===1)return;c.porque=m;if(performance.now()-c.subiu<25000)c.espera=Math.min(c.espera*2,300000);c.quer=1;c.pula=true;c.ruim=0;c.bom=0;if(!leve)motor.postMessage({leve:leve=true});chave(1)};
 function controle(){const t=performance.now();if(t-ctl<250)return;ctl=t;let usa=false;for(const [id,c] of [...canais]){const ms=c.ms=fila(c);
   if(c.quer==null){if(c.cam===0){if(ms>300&&t-c.desde>3000){if(++c.ruim>=3||ms>900)desce(c,'fila '+Math.round(ms))}else if(ms>1500)desce(c,'fila inicio '+Math.round(ms));else c.ruim=0}
    else{if(ms>800&&!c.pula){c.pula=true;c.falhas.push(t);c.falhas=c.falhas.filter(x=>t-x<45000);if(c.falhas.length>=2){normal(id);setTimeout(()=>pessoas.has(id)&&unico(id),180000);continue}}
     if(ms<250&&!c.pula&&pessoas.get(id)?.teto!=='c'){c.bom||=t;if(t-c.bom>c.espera){c.quer=0;c.subiu=t;c.bom=0;chave(0)}}else c.bom=0}}
   if((c.pula||c.quer!=null)&&ms<120&&t-c.pediu>500){c.pediu=t;chave(c.quer??c.cam)}
   if(c.cam===1||c.quer===1)usa=true}
  if(usa!==leve)motor.postMessage({leve:leve=usa})}
 if(motor)motor.onmessage=e=>{const m=e.data;if(m.pecas){if(!m.cam)totF++;for(const c of canais.values()){if(c.ch.readyState!=='open')continue;
    if(m.key&&m.cam===(c.quer??c.cam)&&fila(c)<400){if(c.quer!=null){c.cam=c.quer;c.quer=null;c.desde=performance.now()}c.pula=false}
    if(m.cam!==c.cam||c.pula)continue;try{for(const p of m.pecas)c.ch.send(p);env+=m.bytes}catch{c.pula=true}}controle()}
   if(m.aviso)console.warn('motor',m.aviso);if(m.modo&&!m.cam)modo=m.w+'x'+m.h+(m.modo==='prefer-hardware'?', placa de vídeo':', processador');if(m.erro){console.warn('motor',m.erro);todosNormais();
   // a placa pode recusar mais um compressor na hora da troca: espera os outros fecharem e tenta de novo
   if(filme&&++mErros<=3){clearTimeout(mVolta);mVolta=setTimeout(()=>{if(!filme||$('q').value==='3400')return;motor.postMessage({ajusta:1,...ajuste()});for(const id of pessoas.keys())if(pcDe(id)?.sabe)unico(id)},7000)}}};
 const direto=()=>motor?.postMessage({direto:canais.size>0});
 async function unico(id){const pc=pcDe(id);if(pc)pc.sabe=true;if(!motor||!pc||pc.naNuvem||$('q').value==='3400'||canais.has(id))return;try{const ch=await vdo.openChannel(id,'filme',{ordered:true});ch.binaryType='arraybuffer';canais.set(id,{ch,cam:0,quer:null,pula:true,ruim:0,bom:0,desde:performance.now(),espera:20000,subiu:-1e9,falhas:[],pediu:0,ms:0});direto();if(pessoas.get(id)?.teto==='c')desce(canais.get(id),'escolha');pc.unico=true;await firme(pc);chave(0)}catch(e){console.warn('canal',e.message)}}
 async function normal(id){const c=canais.get(id);canais.delete(id);direto();c?.ch.close();const pc=pcDe(id);if(pc){pc.unico=false;await firme(pc)}}
 function todosNormais(){for(const id of [...canais.keys()])normal(id)}
 // Pela Cloudflare: manda uma vez e o servidor deles distribui. Se cair, todo mundo volta sozinho para o Direto
 let nv=null,nvSid='',nvU=null,nvTenta=0;const tetos=new Map(),viaN=()=>$('via').value==='nuvem'&&$('q').value!=='3400',livreQ=()=>$('quemQ').value==='cada';
 const nvCams=()=>{const l=[...pessoas.values()].map(p=>p.teto||'a');return (l.length?'':'a')+[...new Set(l)].join('')},nvUsa=()=>{if(!nv)return;const eu=nv,n=nvCams();eu.ajusta({uso:[...new Set(eu.uso+n)].join('')});clearTimeout(nvUsa.t);nvUsa.t=setTimeout(()=>nv===eu&&eu.ajusta({uso:nvCams()}),8000)},mandaTeto=(id,p=pessoas.get(id))=>p&&manda({t:'teto',q:p.teto||'a',livre:livreQ()},id);
 function poeTeto(id,q){const p=pessoas.get(id);if(!p||!/^[abc]$/.test(q))return;p.teto=q;tetos.set(p.cid,q);mandaTeto(id);nvUsa();const c=canais.get(id);if(c){if(q==='c')desce(c,'escolha');else if(c.porque==='escolha'){c.espera=1000;c.porque=''}}}
 async function nvLiga(){if(nv||!filme||!viaN()||!CONTA.eu&&!self.testeN)return;const f=filme,eu=nv=new NuvemSai(m=>nv===eu&&nvCai(m));try{let v=f.getVideoTracks()[0];const s=v.getSettings();if(motor){const g=new MediaStreamTrackGenerator({kind:'video'});motor.postMessage({copia:g.writable},[g.writable]);v=g}
   const sid=await eu.abre({v,a:f.getAudioTracks()[0],taxa:Math.min(8e6,+$('q').value*1000||8e6),redz:REDUZ[$('q').value]||1,alto:s.height||1080,s60:S60,motor,fps:FPS()});if(nv!==eu||filme!==f)return eu.fecha();nvSid=sid;nvTenta=0;await eu.ajusta({uso:nvCams()});estado();nvPinta()}catch(e){console.warn('nuvem',e.message);if(nv===eu)nvCai(e.message)}}
 // volta: primeiro o Direto recomeca para cada um, so depois a Cloudflare fecha. Assim ninguem ve buraco
 function nvSolta(){const eu=nv;nv=null;nvSid='';if(!eu)return;for(const [id,p] of pessoas){p.nuv=null;const pc=pcDe(id);if(pc?.naNuvem){pc.naNuvem=false;firme(pc);if(pc.sabe)unico(id)}}estado();setTimeout(()=>{eu.fecha();if(!nv)motor?.postMessage({copia:null})},filme?4500:0);nvPinta()}
 const NVE={limite:'O limite grátis da Cloudflare está quase no fim',desligado:'A Cloudflare ainda não foi ativada'};function nvCai(m){nvSolta();if(!filme)return;const fim=NVE[m];aviso((fim||'A Cloudflare falhou')+'. Passei todo mundo para o Direto'+(fim||nvTenta>=2?'.':', e tento de novo em 1 minuto.'));if(!fim&&++nvTenta<=2)setTimeout(()=>{if(filme&&!nv){aviso();nvLiga()}},60000)}
 const gbT=x=>x.toLocaleString('pt-BR',{maximumFractionDigits:x<10?1:0});function nvPinta(){const on=!!nvU?.ligado,x=$('nvUso');$('via').options[1].disabled=!on;$('via').options[1].textContent=on?'Cloudflare':'Cloudflare (falta ativar)';x.hidden=!on;if(!on)return;const sobra=Math.max(0,nvU.trava-nvU.gb);$('nvBar').style.width=Math.min(100,nvU.gb/nvU.tudo*100)+'%';x.classList.toggle('ruim',sobra<100);
  $('nvTxt').textContent='Cloudflare: '+gbT(nvU.gb)+' de '+gbT(nvU.tudo)+' GB neste mês. '+(sobra?'Dá para umas '+Math.floor(sobra/18.5)+' horas de filme com 5 pessoas.':'Passou do limite seguro, então só o Direto funciona até virar o mês.')}
 async function nvLe(){if(!CONTA.eu&&!self.testeN)return;try{nvU=await api('nuvem',self.testeN?{headers:{'x-teste':self.testeN}}:{});nvPinta();if(nvU.gb>=nvU.trava&&nv)nvCai('limite')}catch{}}setInterval(()=>(nv||!document.hidden)&&nvLe(),30000);document.addEventListener('conta',nvLe);
 $('via').value=localStorage.via==='nuvem'?'nuvem':'direto';$('via').onchange=()=>{localStorage.via=$('via').value;nvTenta=0;aviso();if(viaN())nvLiga();else nvSolta()};
 $('quemQ').value=localStorage.quemQ==='cada'?'cada':'dono';$('quemQ').onchange=()=>{localStorage.quemQ=$('quemQ').value;for(const id of pessoas.keys())mandaTeto(id);pinta()};
 self.medeNuvem=async()=>({sid:!!nvSid,uso:nv?.uso,...await nv?.mede()});
 self.medeUnico=()=>({modo,leve,canais:[...canais.values()].map(c=>({cam:c.cam,quer:c.quer,pula:c.pula,ms:Math.round(c.ms),espera:c.espera,porque:c.porque}))});
 const X=extrasDono({manda,pessoas,fala:m=>fala(m)}),J=jogosDono({manda,mudou:()=>estado(),vendo:()=>!!filme&&!pausado&&!contando(),nome:()=>eu.n});let volta=0,alvo=0;const contando=()=>alvo>Date.now();
 // Avisa o site o que esta passando, para o programinha do Discord (so com login)
 let iniF=0,tAg=0;const avisaAgora=()=>{if(!CONTA.eu)return;clearTimeout(tAg);tAg=setTimeout(()=>api('agora',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({filme:!!filme,jg:J.on(),nome:$('nome').value.trim(),pausado:pausado||contando(),turma:pessoas.size,ini:iniF})}).catch(()=>{}),700)};setInterval(()=>{if(filme)avisaAgora()},40000);
 const estado=para=>{self.hudC={filme:!!filme,pausado,ini:iniF,conta:alvo};if(!para)avisaAgora();manda({t:'estado',cb:minha.slice(0,8),com:contando()?alvo-Date.now():0,resta:pausado&&volta?Math.max(0,volta-Date.now()):null,v:VERSAO,nome:$('nome').value.trim(),tema:$('tema').value,filme:!!filme,nuvem:filme?nvSid:'',tp:filme&&!contando()?posT():null,wc:wcOn(),wn:wc&&pausado?{n:wc.n}:null,jg:J.on(),pausado,gente:lista(),ocup:ocupados()},para)};
 $('copiar').onclick=async()=>{await navigator.clipboard.writeText($('link').value);$('copiar').textContent='Copiado';setTimeout(()=>$('copiar').textContent='Copiar',1500)};
 $('tema').onchange=()=>{localStorage.tema=$('tema').value;link();meu();for(const p of pessoas.values())p.b=daVez(p.b,$('tema').value);pinta();estado()};
 $('nome').value=localStorage.nome||'';$('nome').onchange=()=>{localStorage.nome=$('nome').value;estado()};
 if(localStorage.qv!=='2'){localStorage.qv='2';if(motor)localStorage.q='8000'}if(!REDUZ[localStorage.q])localStorage.q=motor?'8000':'3500';$('q').value=localStorage.q;$('q').onchange=async()=>{localStorage.q=$('q').value;await vdo?.updatePublisherMedia({videoBitrate:taxaN()+'kbps'});for(const pc of pcs)if(pc.connectionState!=='closed')await firme(pc);motor?.postMessage({ajusta:1,...ajuste()});if(!viaN())nvSolta();else if(nv)nv.ajusta({taxa:Math.min(8e6,+$('q').value*1000),redz:REDUZ[$('q').value]});else nvLiga();if($('q').value==='3400')todosNormais();else for(const id of pessoas.keys())if(pcDe(id)?.sabe)unico(id)};
 $('fps').value=FPS();$('fps').onchange=async()=>{localStorage[S60?'fps60':'fps']=$('fps').value;const n=FPS();try{await filme?.getVideoTracks()[0].applyConstraints({width:{max:1920},height:{max:1080},frameRate:{ideal:n,max:n}})}catch(e){console.warn('fps',e.message)}motor?.postMessage({ajusta:1,...ajuste()});nv?.ajusta({fps:n});for(const pc of pcs)if(pc.connectionState!=='closed')await firme(pc)};
 // Primeiro clique pergunta, o segundo faz
 const certeza=(b,faz)=>{const txt=b.textContent;let t;b.onclick=()=>{if(b.classList.contains('certeza')){clearTimeout(t);b.classList.remove('certeza');b.textContent=txt;faz()}else{b.classList.add('certeza');b.textContent='Confirma?';t=setTimeout(()=>{b.classList.remove('certeza');b.textContent=txt},3000)}}};
 const nomesFora=new Map(),banC=new Set();
 // banido no painel de membros: sai da sala na hora
 self.baniuC=l=>{for(const k of l)banC.add(k);for(const [id,p] of [...pessoas])if(p.ac&&banC.has(p.ac))tira(id)};
 function pinta(){if($('gente').contains(document.activeElement)&&document.activeElement.matches('.qP'))document.activeElement.blur();$('qtd').textContent=pessoas.size;setTimeout(()=>X.mudou(),0);const cx=$('gente');cx.replaceChildren();if(!pessoas.size)cx.append(cria('p','','Ninguém ainda. Manda o link para a galera.'));
  for(const [id,p] of pessoas){const g=cria('div','g'),b=cria('button','s','Tirar');b.setAttribute('aria-label','Tirar '+p.n);certeza(b,()=>tira(id));const m=cria('span','nm');m.append(cria('b','',p.n),p.sinal=cria('small',p.cls??'nada',p.txt||'chegou agora'));if(livreQ()){if(p.teto&&p.teto!=='a')m.append(cria('small','nada','escolheu '+(p.teto==='b'?'720p':'leve')))}else{const s=cria('select','qP');s.setAttribute('aria-label','Qualidade de '+p.n);s.append(new Option('Automática','a'),new Option('Até 720p','b'),new Option('Leve','c'));s.value=p.teto||'a';s.onchange=()=>poeTeto(id,s.value);g.append(s)}if(p.f){const x=cria('button','s','Tirar foto');x.onclick=()=>{p.f='';manda({t:'foto',cb:minha.slice(0,8),k:p.k,f:''});pinta()};g.prepend(figura(p),m);g.append(x,b)}else{g.prepend(figura(p),m);g.append(b)}cx.append(g)}
  for(const [cid,p] of nomesFora){const g=cria('div','g saiu'),b=cria('button','s','Deixar voltar');b.onclick=()=>{fora.delete(cid);nomesFora.delete(cid);pinta()};const m=cria('span','nm');m.append(cria('b','',p.n),cria('small','nada','tirado da sala'));g.append(figura(p),m,b);cx.append(g)}}
 function fala(m){escreve($('msgsD'),m);manda({t:'msg',...m})}
 const pcDe=id=>{const c=vdo?.connections?.get(id);return c?.publisher?.pc};
 function tira(id){const p=pessoas.get(id);if(!p)return;fora.add(p.cid);nomesFora.set(p.cid,p);manda({t:'fora'},id);sai(id,' foi tirado da sala');setTimeout(()=>pcDe(id)?.close(),400)}
 function sai(id,como=' saiu'){const p=pessoas.get(id);if(!p)return;pessoas.delete(id);X.saiu?.(p);ritmo.delete(id);canais.delete(id);direto();nvUsa();pinta();fala({aviso:p.n+como});estado()}
 async function chegou(id,d){const agora=Date.now();
  if(d.t==='oi'){const cid=String(d.cid||'').slice(0,40);if(fora.has(cid)){manda({t:'fora'},id);setTimeout(()=>pcDe(id)?.close(),400);return}
   if(pessoas.has(id))return estado(id);const p={...limpaPessoa(d.p),cid,ac:String(d.ac||'').slice(0,16)};if(p.ac&&banC.has(p.ac)){manda({t:'fora'},id);setTimeout(()=>pcDe(id)?.close(),400);return}p.b=daVez(p.b,$('tema').value);if(!soMeu(p.b,p.ac))p.b%=BASE;p.c%=NC;for(const [i,x] of pessoas)if(x.cid===cid)pessoas.delete(i);if(!p.f&&p.b>=BASE&&ocupados().includes(p.b)){estado(id);return manda({t:'ocupado',b:p.b},id)}p.k=++conta;
   const nomes=new Set([eu.n,...[...pessoas.values()].map(x=>x.n)]);if(nomes.has(p.n)){let k=2;while(nomes.has(p.n.slice(0,10)+' '+k))k++;p.n=p.n.slice(0,10)+' '+k}
   p.teto=tetos.get(cid)||'a';pessoas.set(id,p);nvUsa();const pc=pcDe(id);if(pc){pc.entrou=true;firme(pc)}for(const x of pessoas.values())if(x!==p)foto(x,id);foto(p);pinta();fala({aviso:p.n+' entrou'});mandaTeto(id,p);manda({t:'dentro',k:p.k,wu:wcUsou.has(chaveWc(p)),wm:wc?.k===(p.ac||p.cid)},id);X.entrou(id);return estado()}
  const p=pessoas.get(id);if(!p)return;const r=ritmo.get(id)||{m:[],p:0};ritmo.set(id,r);
  if(d.t==='nuvem'){const pc=pcDe(id);if(!pc)return;pc.naNuvem=!!d.ok&&!!nvSid;p.nuv=null;if(pc.naNuvem)return normal(id);await firme(pc);return pc.sabe&&unico(id)}if(d.t==='nkey'){self.nkeys=(self.nkeys||0)+1;return motor?.postMessage({nvKey:/^[abc]$/.test(d.c)?d.c:'a'})}if(d.t==='wc')return filme&&wcPede(id,p);if(d.t==='voltei'){if(wc&&pausado&&wc.k===(p.ac||p.cid))wcFim();return}if(d.t==='quer'){if(livreQ()){poeTeto(id,String(d.q));pinta()}return}if(d.t==='unico')return unico(id);if(d.t==='normal')return normal(id);if(d.t==='key')return chave(canais.get(id)?.cam||0);if(d.t==='desce'){const c=canais.get(id);return c&&performance.now()-c.desde>3000&&desce(c,'galera '+String(d.m||'').slice(0,30))}
  if(X.chegou(p,d,id)||J.chegou(p,d,id))return;
  if(d.t==='tchau'){const pc=pcDe(id);if(pc){pc.entrou=pc.naNuvem=false;firme(pc)}return sai(id)}
  if(d.t==='saude')return saude(p,d,id);
  if(d.t==='msg'){r.m=r.m.filter(t=>agora-t<10000);const txt=String(d.txt||'').trim().slice(0,160);if(!txt||r.m.length>=6)return;r.m.push(agora);escreve($('msgsD'),{p,txt});manda({t:'msg',p:{n:p.n,b:p.b,c:p.c,k:p.k},txt})}
  if(d.t==='pausa'&&filme&&!pausado&&agora-r.p>20000){r.p=agora;$('quem').textContent=p.n+' pediu pausa';$('pedido').hidden=false;plim(ac);document.title='⏸ '+p.n+' pediu pausa';fala({aviso:p.n+' pediu pausa'})}}
 async function fonte(id){if(canais.has(id))return totF;let n=0;(await pcDe(id)?.getStats())?.forEach(r=>{if(r.type==='media-source'&&r.kind==='video')n=r.frames||0});return n}
 // Compara os quadros que sairam daqui com os que chegaram na pessoa
 const sinal=(p,txt,cls)=>{p.txt=txt;p.cls=cls;if(p.sinal){p.sinal.textContent=txt;p.sinal.className=cls}};
 async function saude(p,d,id){if(pcDe(id)?.naNuvem&&filme){p.visto=Date.now();p.ult=null;const n=d.nv||{},h=n.h|0;return n.gelo>0?sinal(p,'travando um pouco','ruim'):h&&h<=540&&(p.teto||'a')!=='c'&&nv?.alto>560?sinal(p,'imagem leve, a internet está fraca','nada'):sinal(p,h?'imagem boa, '+h+'p':'imagem boa','')}const saiu=await fonte(id),ch=+d.rx||0,a=p.ult;p.ult={saiu,ch};p.visto=Date.now();if(!filme)return sinal(p,'esperando o filme','nada');if(!a)return sinal(p,'medindo','nada');const s=saiu-a.saiu,c=ch-a.ch;if(s<20)return sinal(p,'filme parado','nada');if(c<0)return;const k=canais.get(id);if(k&&c<s*.4){if((p.mal=(p.mal||0)+1)>=4){p.mal=0;normal(id)}}else p.mal=0;c<s*.7?sinal(p,'travando ('+Math.round(100*c/s)+'% dos quadros)','ruim'):k?.cam===1?sinal(p,/pc lento/.test(k.porque||'')?'imagem leve, o PC está no limite':'imagem leve, a internet está fraca','nada'):sinal(p,'imagem boa','')}
 const some=()=>{$('pedido').hidden=true;document.title='Cabine'};
 // Tocador: um programinha no PC do dono le o Stremio pelo Windows (minuto, duracao, pausa) e tambem pausa de verdade
 const TOC='http://127.0.0.1:47811';let toc=null,wc=null,tocT=0,tocE=0,tocCmd=null;const wcUsou=new Set(),passou=new Map();let passouT=0;
 const temToc=()=>!!toc&&Date.now()-toc.q<7000,posT=()=>temToc()&&toc.d>60?{p:Math.round(Math.min(toc.d,toc.p+(toc.a?(Date.now()-toc.q)/1000:0))),d:Math.round(toc.d),a:toc.a}:null,wcOn=()=>!!filme&&temToc()&&$('wcL').checked;
 // o Stremio demora um instante para obedecer: ate la vale o que foi pedido, e nao o que ele ainda mostra
 const mandaToc=a=>{const quer=a==='toca';clearTimeout(tocT);tocT=0;tocCmd={a:quer,ate:Date.now()+6000};if(toc)toc={...toc,p:posDe(toc),a:quer,q:Date.now()};return fetch(TOC+'/'+a,{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).catch(()=>{})},chaveWc=p=>(p.ac||p.cid)+'|'+$('nome').value.trim().toLowerCase();
 const pintaToc=()=>{const o=posT(),l=localStorage.toc==='1';$('tocB').textContent=l?'Desligar':'Ligar no Stremio';$('tocS').textContent=!l?'Mostra para todo mundo em que minuto o filme está.':o?'Stremio: '+(tocN?tocN+', ':'')+relo(o.p)+' de '+relo(o.d)+(o.a?'':', pausado'):temToc()||tocE<3?'Ligado. Abre o filme no Stremio.':'Não achei o programinha no seu PC. Liga ele e, se o Chrome perguntar sobre acessar este aparelho, permite.';$('wcX').hidden=!l;$('alterna').textContent=rotA()};
 const rotA=()=>!pausado?temToc()?'Pausar o filme':'Avisar que pausei':(temToc()?'Continuar o filme':'Avisar que voltou')+(volta?' ('+minSeg(volta-Date.now())+')':'');
 let tocV=false,tocOk=false,tocN='';async function leToc(){if(localStorage.toc!=='1'||tocV)return;tocV=true;try{const r=await fetch(TOC+'/agora',{signal:AbortSignal.timeout(tocOk?2500:60000),cache:'no-store'}),d=await r.json();tocE=0;tocOk=true;if(!Number.isFinite(d.p)||!Number.isFinite(d.d)||d.d<=0){if(toc){toc=null;estado()}tocV=false;return pintaToc()}
   if(tocCmd){if(!!d.a===tocCmd.a||Date.now()>tocCmd.ate)tocCmd=null;else{toc.q=Date.now();if(tocCmd.a)toc.p=d.p;tocV=false;return pintaToc()}}
   const o=posT(),novo={p:d.p,d:d.d,a:!!d.a,q:Date.now()-Math.min(3000,Math.max(0,d.ha|0))},muda=!o||o.a!==novo.a||Math.abs(o.d-d.d)>2||Math.abs(o.p-posDe(novo))>3;toc=novo;
   // pausou ou soltou no Stremio: avisa a galera sozinho. Espera um tico, porque pular de cena tambem pausa por um instante
   if(filme&&!contando()&&novo.a===pausado&&novo.p<novo.d-5){if(!tocT)tocT=setTimeout(()=>{tocT=0;if(filme&&!tocCmd&&temToc()&&toc.a===pausado){if(toc.a){wc=null;pausa(false)}else pausa(true,0)}},900)}
   const nt=String(d.t||'').slice(0,80);self.nomeAuto?.(nt,d.d,!!d.a,!!filme);tocN=nt;if(filme&&muda)estado()}catch{tocE++;if(toc&&!temToc()){toc=null;estado()}}tocV=false;pintaToc()}
 const posDe=x=>x.p+(x.a?(Date.now()-x.q)/1000:0);setInterval(leToc,1000);$('tocB').onclick=()=>{localStorage.toc=localStorage.toc==='1'?'0':'1';toc=null;tocE=0;leToc();pintaToc();if(filme)estado()};$('wcL').checked=localStorage.wc!=='0';$('wcL').onchange=()=>{localStorage.wc=$('wcL').checked?'1':'0';if(filme)estado()};
 // tempo assistido de verdade: so conta com o filme andando e a pessoa na sala
 setInterval(()=>{const a=Date.now(),dt=Math.min(5000,a-passouT);passouT=a;if(!filme||pausado||contando()||temToc()&&!toc.a)return;passou.set('',(passou.get('')||0)+dt);for(const p of pessoas.values())passou.set(p.cid,(passou.get(p.cid)||0)+dt)},2000);
 self.tempoPassado=()=>Math.round((passou.get('')||0)/6e4);
 const wcFim=()=>{wc=null;mandaToc('toca');pausa(false)};
 function wcPede(id,p){const nao=m=>manda({t:'wcr',ok:0,m},id);if(!wcOn())return nao('A pausa de banheiro está desligada agora.');if(pausado||contando())return nao('O filme já está pausado.');if(wcUsou.has(chaveWc(p)))return nao('Você já usou a sua neste filme.');wcUsou.add(chaveWc(p));X.wc?.(p);wc={k:p.ac||p.cid,n:p.n};mandaToc('pausa');manda({t:'wcr',ok:1},id);pausa(true,5,'Pausa de banheiro: '+p.n+' volta em até 5 minutos')}
 let relP;function pausa(x,m=x?+$('tempoP').value:0,txt){pausado=x;if(!x)wc=null;volta=m?Date.now()+m*60000:0;some();clearInterval(relP);const rot=()=>{$('alterna').textContent=rotA();if(volta&&Date.now()>=volta){clearInterval(relP);if(pausado){plim(ac);if(wc)wcFim()}}};rot();if(m)relP=setInterval(rot,500);$('tempoP').hidden=x||!filme;fala({aviso:txt||(x?m?'Intervalo de '+m+' minutos':'Pausado, já volta':'Voltou!')});estado()}
 // Contagem para o filme: todo mundo ve o relogio, e a imagem so aparece no zero
 let relC,ultC=99;function marca(min){clearInterval(relC);ultC=99;alvo=min?Date.now()+min*60000:0;let avisou=false;const rot=()=>{const r=alvo-Date.now(),b=$('contar');{const s=Math.ceil(r/1000);if(alvo&&s<=10&&s>=1&&s!==ultC){ultC=s;self.som?.bip(s)}}if(alvo&&r<=0){clearInterval(relC);alvo=0;iniF=Date.now();X.zera();if(!self.som?.vai())plim(ac);const t=filme?'Dá o play no filme! A galera já está vendo.':'A contagem acabou. Escolhe o filme e transmite.';aviso(t);document.title='▶ Dá o play';setTimeout(()=>{if($('aviso').textContent===t)aviso();some()},15000);estado()}else if(alvo&&r<=10000&&!avisou){avisou=true;if(!self.som?.ok())plim(ac);aviso('Prepara o play: faltam 10 segundos.')}
   $('tempoC').hidden=!!alvo;b.classList.toggle('on',!!alvo);b.textContent=alvo?'Cancelar contagem ('+minSeg(alvo-Date.now())+')':'Contar para o filme'};rot();if(alvo)relC=setInterval(rot,250);else if(/^Prepara/.test($('aviso').textContent))aviso()}
 $('contar').onclick=()=>{ac.resume();if(alvo){marca(0);fala({aviso:'A contagem foi cancelada'})}else{const m=+$('tempoC').value;marca(m);fala({aviso:'O filme começa em '+(m===1?'1 minuto':m+' minutos')})}estado()};
 $('pausei').onclick=()=>{if(temToc())mandaToc('pausa');pausa(true)};$('alterna').onclick=()=>{if(temToc())mandaToc(pausado?'toca':'pausa');pausa(!pausado)};$('ignora').onclick=()=>{some();fala({aviso:eu.n+': segura aí, agora não dá'})};
 $('falaD').onsubmit=e=>{e.preventDefault();const txt=$('txtD').value.trim();if(txt)fala({p:{n:eu.n,b:eu.b,c:eu.c},txt});$('txtD').value=''};
 // Quem pode abrir: o dono, ou quem ele liberou (cabine reduzida). Sem servidor, vale o link com codigo
 let passe=null,batida;const avisaCab=o=>api('cabine',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:minha,s60:true,...o})});
 const fecha=async t=>{clearInterval(batida);await parar();await vdo?.disconnect();vdo=null;delete $('dono').dataset.no;$('comecar').disabled=true;aviso(t)};
 const libera=()=>passe??=new Promise(ok=>{$('comecar').disabled=true;const sim=()=>{$('comecar').disabled=!navigator.mediaDevices?.getDisplayMedia;if($('comecar').disabled)aviso('Este aparelho não consegue transmitir. Abre a cabine num computador, no Chrome ou no Edge.');ok(true)};
  document.addEventListener('semapi',sim,{once:true});document.addEventListener('semlogin',()=>$('entraC').hidden=false,{once:true});
  const tenta=async assume=>{let r;try{r=await avisaCab({op:'abre',assume})}catch(e){aviso(e.message==='403'?'A cabine é só para quem o dono liberou. Fala com ele no Discord.':'Não deu para abrir a cabine. Atualiza a página.');return}
   if(r.troca){sessionStorage.removeItem('sala');localStorage.removeItem('sala');location.reload();return}document.body.classList.toggle('simples',r.papel!=='dono');if(!r.ok){aviso(r.quem+' está com a cabine aberta. Só uma funciona por vez.');if(r.papel==='dono'){const b=cria('button','s','Assumir a cabine');b.onclick=()=>{aviso();tenta(true)};$('aviso').append(' ',b)}else{const b=cria('button','s','Tentar de novo');b.onclick=()=>{aviso();tenta()};$('aviso').append(' ',b)}return}
   batida=setInterval(async()=>{try{const r=await avisaCab({op:'vive'});if(r.fora)self.baniuC(r.fora);if(!r.ok)fecha((r.quem||'Outra aba')+' assumiu a cabine. Pode fechar esta.')}catch(e){if(e.message==='403')fecha('O dono tirou a sua permissão da cabine.')}},25000);addEventListener('pagehide',()=>navigator.sendBeacon('/api/cabine',JSON.stringify({id:minha,s60:true,op:'sai'})));sim()};
  if(CONTA.eu)tenta();else document.addEventListener('conta',()=>tenta(),{once:true})});
 async function abre(){if(!await libera())return;
  const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d');setInterval(()=>{if(!filme)x.fillRect(0,0,1280,720)},500);
  mudoV=c.captureStream(5).getVideoTracks()[0];mudoA=ac.createMediaStreamDestination().stream.getAudioTracks()[0];
  vdo=novo();
  vdo.addEventListener('dataReceived',e=>{const d=e.detail.data;if(d&&d.cinema===1)chegou(e.detail.uuid,d)});
  vdo.addEventListener('dataChannelOpen',e=>estado(e.detail.uuid));vdo.addEventListener('peerDisconnected',e=>sai(e.detail.uuid));
  await vdo.connect();await vdo.joinRoom({room:ROOM,password:sala});
  await vdo.publish(new MediaStream([mudoV,mudoA]),{streamID:ID,room:ROOM,password:sala,media:{video:{maxBitrate:taxaN()+'kbps'},audio:{maxBitrate:'192kbps'}}});
  $('dono').dataset.no='ar'}
 setInterval(()=>{for(const p of pessoas.values())if(p.visto&&Date.now()-p.visto>15000)sinal(p,'sem resposta','ruim')},5000);
 // Mini cabine: pedidos, pausa e conversa numa janelinha por cima do filme
 const DPc=window.documentPictureInPicture;$('mini').hidden=!DPc;let jan=null;
 $('mini').onclick=async()=>{if(jan)return jan.close();try{jan=await DPc.requestWindow({width:360,height:460})}catch{jan=null;return}const w=jan,dd=w.document;dd.title='Mini cabine';for(const s of document.querySelectorAll('style'))dd.head.append(dd.importNode(s,true));dd.body.className='mini';const volta=[];for(const i of ['alertas','vaiPausa','vaiPapo']){const e=$(i),m=document.createComment(i);e.querySelectorAll('[id]').forEach(x=>$(x.id));e.replaceWith(m);volta.push([m,e]);dd.body.append(e)}$('msgsD').scrollTop=1e6;$('mini').textContent='Fechar mini cabine';
  w.addEventListener('pagehide',()=>{for(const [m,e] of volta)m.replaceWith(e);jan=null;$('mini').textContent='Mini cabine';$('msgsD').scrollTop=1e6})};
 const pintaVale=()=>{$('valeS').textContent=$('vale').checked?'Ao encerrar, todo mundo ganha o ingresso.':'Teste: ninguém ganha ingresso nem carimbo.';$('valeX').classList.toggle('nao',!$('vale').checked)};$('vale').checked=localStorage.vale!=='0';$('vale').onchange=()=>{localStorage.vale=$('vale').checked?'1':'0';pintaVale()};pintaVale();
 meu();pinta();pintaToc();leToc();document.title='Cabine';abre().catch(e=>aviso('Não consegui abrir a sala: '+e.message+'. Atualiza a página.'));
 async function troca(v,a){const s=vdo.localStream;for(const [k,t] of [['video',v],['audio',a]]){const antigo=s.getTracks().find(x=>x.kind===k);if(antigo&&antigo!==t)await vdo.replaceTrack(antigo,t)}}
 $('comecar').onclick=async()=>{aviso();ac.resume();let f;
  try{f=await navigator.mediaDevices.getDisplayMedia({
   video:{width:{max:1920},height:{max:1080},frameRate:{ideal:FPS(),max:FPS()}},
   audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,suppressLocalAudioPlayback:false,restrictOwnAudio:true},
   systemAudio:'exclude',windowAudio:'window',monitorTypeSurfaces:'exclude',selfBrowserSurface:'exclude',surfaceSwitching:'exclude'})}
  catch(e){if(e.name!=='NotAllowedError')aviso('O navegador não deixou capturar: '+e.message);return}
  const v=f.getVideoTracks()[0],a=f.getAudioTracks()[0],larga=t=>{f.getTracks().forEach(t=>t.stop());aviso(t)};
  if(v.getSettings().displaySurface==='monitor')return larga('Tela inteira leva junto o som do Discord. Escolhe a aba ou a janela do filme.');
  if(!a)return larga('Veio sem som. Escolhe de novo e liga a opção de compartilhar o áudio, no rodapé da janelinha.');
  if(!$('dono').dataset.no)return larga('A sala ainda está abrindo. Espera uns segundos e tenta de novo.');
  window.ocupado=true;v.contentHint='motion';a.contentHint='music';v.addEventListener('ended',parar);filme=f;pausado=false;await troca(v,a);if(motor){const r=new MediaStreamTrackProcessor({track:v,maxBufferSize:4}).readable;motor.postMessage({comprime:r,...ajuste()},[r])}
  $('previa').srcObject=f;$('comecar').hidden=true;$('parar').hidden=$('alterna').hidden=$('tempoP').hidden=false;X.comecou();iniF=Date.now();$('alterna').textContent=rotA();medir(f);estado();nvTenta=mErros=0;passou.clear();passouT=Date.now();nvLiga()};
 function medir(f){$('somcx').hidden=false;const n=ac.createAnalyser();n.fftSize=1024;const src=ac.createMediaStreamSource(new MediaStream(f.getAudioTracks()));src.connect(n);const d=new Float32Array(1024);
  const passo=()=>{if(filme!==f)return src.disconnect();n.getFloatTimeDomainData(d);const r=Math.sqrt(d.reduce((s,x)=>s+x*x,0)/1024);$('nivel').style.width=Math.min(100,Math.max(0,(20*Math.log10(r+1e-6)+60)*1.9))+'%';setTimeout(passo,60)};passo()}
 async function parar(){const f=filme;if(!f)return;filme=null;nvSolta();motor?.postMessage({para:1});window.ocupado=false;pausado=false;some();await troca(mudoV,mudoA);f.getTracks().forEach(t=>t.stop());$('previa').srcObject=null;$('comecar').hidden=false;$('parar').hidden=$('alterna').hidden=$('tempoP').hidden=$('somcx').hidden=true;volta=0;clearInterval(relP);$('envio').textContent='Nada ainda';estado();for(const [id,p] of pessoas)manda({t:'viu',m:Math.round((passou.get(p.cid)||0)/6e4)},id);if($('vale').checked)X.acabou($('nome').value.trim());else if(Date.now()-iniF>6e4)fala({aviso:'Essa sessão não valeu ingresso'})}
 certeza($('parar'),parar);addEventListener('beforeunload',e=>{if(filme)e.preventDefault()});
 setInterval(async()=>{if(await versaoNova())aviso(filme?'Saiu uma versão nova da página. Atualiza quando encerrar a sessão.':'Saiu uma versão nova da página. Aperta F5 para atualizar.')},180000);
 let antes=0,t0=performance.now(),nvB=0;setInterval(async()=>{let b=0,q='',lim='';const fps=[];for(const pc of pcs){if(['closed','failed'].includes(pc.connectionState)){pcs.delete(pc);continue}(await pc.getStats()).forEach(r=>{if(r.type==='outbound-rtp'){b+=r.bytesSent;if(r.kind==='video'&&r.frameWidth){q=r.frameWidth+'x'+r.frameHeight;fps.push(r.framesPerSecond||0);if(r.qualityLimitationReason==='bandwidth')lim='internet no limite';else if(r.qualityLimitationReason==='cpu'&&!lim)lim='PC no limite'}}})}
  const uF=totF-antF;antF=totF;if(filme&&canais.size){const dt=performance.now()-t0,lv=[...canais.values()].filter(c=>c.cam).length;$('envio').textContent=modo+', '+Math.round(uF/(dt/1000))+' quadros/s, '+(env*8/dt/1000).toFixed(1).replace('.',',')+' Mbps no total'+(lv?' ('+lv+(lv===1?' pessoa':' pessoas')+' na imagem leve)':'');q=''}env=0
  const t=performance.now();if(filme&&nvSid&&nv){const m=await nv.mede(),z=$('envio');z.textContent='Cloudflare: '+(m.q||'começando')+', '+Math.round(m.fps||0)+' quadros/s, '+(Math.max(0,m.bytes-nvB)*8/Math.max(200,t-t0)/1000).toFixed(1).replace('.',',')+' Mbps no total'+(m.lim==='bandwidth'?' (internet no limite)':m.lim==='cpu'?' (PC no limite)':'')+(canais.size?', '+canais.size+' no Direto':'');nvB=m.bytes;q=''}if(filme&&q)$('envio').textContent=q+', '+(Math.max(0,b-antes)*8/(t-t0)/1000).toFixed(1).replace('.',',')+' Mbps no total, '+Math.round(Math.min(...fps))+' quadros/s'+(lim?' ('+lim+')':'');antes=b;t0=t;
  for(const id of [...pessoas.keys()]){const pc=pcDe(id);if(!pc||['closed','failed'].includes(pc.connectionState))sai(id)}},2000)}

function plateia(){
 const v=$('filme');let noSaguao=true,vdo,est={nome:'',com:0,filme:false,pausado:false,gente:[]},dentro=false,expulso=false,ligado=false,janela=null,novas=0,ac,ganho,fonte;
 let eu;try{eu=JSON.parse(localStorage.eu)}catch{}eu=eu?limpaPessoa(eu):{n:'',b:Math.random()*BASE|0,c:Math.random()*NC|0};const temaL=new URLSearchParams(location.search).get('tema');let tema=temaL??TEMA_ATUAL;eu.c%=NC;const querB=eu.b;eu.b=daVez(eu.b,tema);const cid=sessionStorage.cid||(sessionStorage.cid=crypto.randomUUID());
 $('texto').textContent='Escolhe seu bonequinho, senta no sofá e deixa a voz rolando na Sala 1.';$('entrada').hidden=false;$('apelido').value=eu.n==='Sem nome'?'':eu.n;
 let cabF;const fotos=new Map(),comFoto=p=>({...p,f:p?.f||fotos.get(p?.k)||''});
 let meuK=0;const X=extrasGaleria({manda:d=>manda(d),eu:()=>eu,lugar:()=>meuK,aberta:()=>ligado&&dentro,mostraDepois:x=>{document.body.classList.toggle('avaliando',x);if(!x)mostra()}});const J=jogosGaleria({manda:d=>manda(d),vendo:()=>dentro&&!$('tela').hidden&&!est.pausado&&!contando(),ligado:()=>!!est.jg&&est.filme});const contando=()=>ligado&&est.com>Date.now();self.contaFilme=()=>contando()?est.com-Date.now():0;$('sairDepois').onclick=()=>{$('depois').hidden=true;document.body.classList.remove('avaliando');mostra()};
 new MutationObserver(()=>$('tela').classList.toggle('reage',!$('reaCx').hidden)).observe($('reaCx'),{attributes:true,attributeFilter:['hidden']});
 // Intervalo: com contagem se a cabine escolheu, so o aviso se nao
 const rotP=()=>{const r=est.volta?est.volta-Date.now():0;$('pausado').textContent=est.wn&&r>0?'Pausa de banheiro: '+est.wn+' volta em '+minSeg(r):!est.volta?'Pausado, já volta':r>0?'Intervalo, volta em '+minSeg(r):'Já vai voltar'};setInterval(()=>{if(est.pausado&&est.volta)rotP()},500);
 const senta=(l,onde='fila')=>{const f=$(onde);f.replaceChildren();const ps=l.map(comFoto).map(limpaPessoa).slice(0,12).map(p=>{const e=cria('div','pes'),g=cria('div','fig');g.innerHTML=boneco(p,false);if(p.b>=BASE&&!p.f){g.firstChild.classList.add('esp');e.classList.add('gr')}const n=cria('span','',p.n);n.style.color=CORES[p.c];e.append(n,g);return e});ps.splice(Math.ceil(ps.length/2),0,(()=>{const x=cria('div');x.innerHTML=unico($('tpip').innerHTML);return x.firstElementChild})());f.append(...ps)};
 const prova=()=>{[...$('escB').children,...$('escE').children].forEach(b=>{const i=+b.dataset.b;b.classList.toggle('on',i===eu.b);b.innerHTML=boneco({b:i,c:eu.c});b.setAttribute('aria-pressed',i===eu.b&&!eu.f);if(eu.f)b.classList.remove('on');const o=(est.ocup||[]).includes(i);b.disabled=o;b.title=BONECOS[i][0]+(o?' (já escolhido)':'')});$('semFoto').hidden=!eu.f;$('minhaFoto').textContent=eu.f?'Trocar a foto':'Usar uma foto minha';[...$('escC').children].forEach((b,i)=>{b.classList.toggle('on',i===eu.c);b.setAttribute('aria-pressed',i===eu.c)});senta([{...eu,n:$('apelido').value||'Você'}])};
 const fazB=()=>{$('escB').replaceChildren();$('escE').replaceChildren();BONECOS.forEach(([n],i)=>{if(daVez(i,tema)!==i||!soMeu(i,CONTA.eu?.cod))return;const b=cria('button');b.dataset.b=i;b.setAttribute('aria-label',n);b.title=n;b.onclick=()=>{eu.b=i;eu.f='';prova()};$(i<BASE?'escB':'escE').append(b)});const so=Object.keys(SO).some(b=>SO[b]===CONTA.eu?.cod);$('esp').hidden=!TEMAS[tema]&&!so;$('espN').textContent=(TEMAS[tema]?'Especial da sessão: '+TEMAS[tema].nome:'')+(so?(TEMAS[tema]?', e o que é só seu':'Só seu'):'')};fazB();CORES.slice(0,NC).forEach((c,i)=>{const b=cria('button');b.style.background=c;b.setAttribute('aria-label','Cor '+(i+1));b.onclick=()=>{eu.c=i;prova()};$('escC').append(b)});
 $('minhaFoto').onclick=()=>$('arq').click();$('semFoto').onclick=()=>{eu.f='';prova()};
 // Corta no meio, reduz para 112 px e refaz a imagem (isso tambem apaga local e outros dados da foto)
 $('arq').onchange=()=>{const a=$('arq').files[0];$('arq').value='';if(a)corta(a)};const corta=async a=>{try{const f=await reduzFoto(a,112);eu.f=f;prova()}catch{$('texto').textContent='Não consegui abrir essa imagem. Tenta outra, em JPG ou PNG.'}};
 document.addEventListener('boneco',()=>{if(dentro)return;try{const x=limpaPessoa(JSON.parse(localStorage.eu));eu={...eu,b:x.b,c:x.c,n:eu.n&&eu.n!=='Sem nome'?eu.n:x.n};if(!$('apelido').value)$('apelido').value=eu.n;if(!noSaguao)prova()}catch{}});setInterval(async()=>{if(noSaguao&&!dentro&&!window.ocupado&&!document.hidden&&!document.querySelector('dialog[open]')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){const n=await versaoNova();if(n)renova(n)}},60000);$('apelido').oninput=prova;$('apelido').onkeydown=e=>{if(e.key==='Enter')$('entrar').click()};prova();
 const manda=d=>{try{vdo?.sendData({cinema:1,...d})}catch{}};
 function volume(){const x=+$('vol').value;$('volt').textContent=x+'%';localStorage.vol=x;const s=v.srcObject;if(x>100&&s?.getAudioTracks().length){if(!fonte){ac=ac||new AudioContext();ac.resume();fonte=ac.createMediaStreamSource(new MediaStream(s.getAudioTracks()));ganho=ac.createGain();const c=ac.createDynamicsCompressor();c.threshold.value=-6;c.ratio.value=12;fonte.connect(ganho).connect(c).connect(ac.destination)}ganho.gain.value=x/100;v.muted=true}
  else{if(fonte){fonte.disconnect();fonte=null}v.muted=false;v.volume=Math.min(1,x/100)}}
 $('vol').value=localStorage.vol||100;$('vol').oninput=volume;$('volt').textContent=$('vol').value+'%';
 // volume num icone: abre a barrinha e a chave dos sons do site
 {const vb=$('volB'),vp=$('volP'),pv=()=>{const x=+$('vol').value;vb.classList.toggle('mudo',!x);vb.classList.toggle('meio',x>0&&x<60);vb.title='Volume '+x+'%'};pv();$('vol').addEventListener('input',pv);vb.onclick=()=>{vp.hidden=!vp.hidden;vb.setAttribute('aria-expanded',!vp.hidden)};document.addEventListener('pointerdown',e=>{if(!vp.hidden&&!e.target.closest('.volC')){vp.hidden=true;vb.setAttribute('aria-expanded',false)}});$('somS').checked=localStorage.semSom!=='1';$('somS').onchange=()=>{localStorage.semSom=$('somS').checked?'':'1'}}
 // relogio do filme: por cima da tela, na espera e no telao da home
 let corria=false,ultS=99;const relogio=()=>{const on=contando();$('contaT').hidden=!on;if(on){const r=est.com-Date.now(),s=Math.ceil(r/1000),n=$('contaN');if(s<=10&&s>=1&&s!==ultS){ultS=s;self.som?.bip(s)}n.textContent=s<=10?s:minSeg(r);n.classList.toggle('fim',s<=10);n.style.setProperty('--g',360-(r%1000)*.36+'deg');$('contaF').textContent=est.nome;if(dentro&&$('tela').hidden)$('texto').textContent='O filme começa em '+minSeg(r)}if(on!==corria){corria=on;if(!on){if(ultS===1)self.som?.vai();ultS=99;self.contaFim=Date.now();est.com=0}if(noSaguao)saguao();else mostra()}};setInterval(relogio,100);
 function mostra(){if(!dentro||expulso)return;const passa=est.filme&&ligado&&!!v.srcObject;$('tela').hidden=!passa;$('espera').hidden=$('lobby').hidden=passa;$('pausado').hidden=!est.pausado;rotP();X.filme(est.filme);J.pinta();if(!est.filme)X.saiFilme();if(!passa&&janela)janela.close();if(!passa&&document.pictureInPictureElement===v)document.exitPictureInPicture().catch(()=>{});
  $('titulo').textContent=est.nome||'Cinema';$('agora').textContent=est.nome;document.title=est.nome||'Cinema';$('quantos').textContent=est.gente.length===1?'1 pessoa na sala':est.gente.length+' pessoas na sala';
  pintaTempo();$('texto').textContent=!ligado?'Procurando a sessão. Ela abre aqui sozinha.':est.filme?'Já vai aparecer...':'Você entrou. O filme aparece aqui assim que começar.';relogio();senta(est.gente.length?est.gente:[eu]);senta(est.gente,'filaF');if(passa&&v.paused)v.play().catch(()=>{v.muted=true;v.play()})}
 // Em que minuto o filme esta: a cabine manda de vez em quando, e aqui o relogio anda sozinho
 const tempoF=()=>{const o=est.tp;return o&&est.filme?{p:Math.min(o.d,o.p+(o.a&&!est.pausado?(Date.now()-o.q)/1000:0)),d:o.d}:null};let wcMeu=false,wcUsei=false,wcC=0,nomeA=null;
 function pintaTempo(){const o=tempoF(),b=$('wcB');for(const [i,on] of [['tempoF',!!o],['tempoB',!!o],['telP',!!o&&noSaguao&&ligado]])$(i).hidden=!on;if(o){const f=o.p/o.d*100+'%';$('tempoF').textContent=relo(o.p)+' de '+relo(o.d);$('tempoB').firstChild.style.width=$('telP').firstChild.style.width=f}
  b.hidden=!est.wc&&!wcMeu;if(wcC&&Date.now()>wcC)wcC=0;b.textContent=wcMeu?'Voltei':wcUsei?'Banheiro usado':wcC?'Pausar 5 min?':'Banheiro';b.classList.toggle('certeza',!!wcC||wcMeu);b.disabled=!wcMeu&&(wcUsei||est.pausado);b.title=wcUsei&&!wcMeu?'É uma pausa de banheiro por filme':'Pausa o filme para todo mundo, até 5 minutos. Uma vez por filme'}
 setInterval(pintaTempo,500);$('wcB').onclick=()=>{if(wcMeu){manda({t:'voltei'});wcMeu=false}else if(wcC){wcC=0;manda({t:'wc'})}else wcC=Date.now()+4000;pintaTempo()};
 // Recebe o video unico (Chrome e Edge); se nao der, fica no jeito normal
 let nv=null,nvErro=0,nvNao=0,teto='a',normalA=null;let motor=null,trilha,chF=null,normalV=null,erros=0,alvo=120,calmo=0,nasceu=0,pior=0;const sabe=self.MediaStreamTrackGenerator&&self.VideoDecoder;
 const poeV=t=>{if(nv?.on){if(!nv.saindo)return;nvTira()}const som=v.srcObject?v.srcObject.getAudioTracks():[];v.srcObject=new MediaStream([...som,t]);if(fonte){fonte.disconnect();fonte=null}volume();mostra();v.play().catch(()=>{})};
 // A espera e a mesma para som e imagem: sobe na hora em que a rede engasga e desce aos poucos quando acalma
 const espera=()=>{for(const pc of pcs)for(const r of pc.getReceivers())if(r.track.kind==='audio')try{r.jitterBufferTarget=motor?alvo:null}catch{}motor?.postMessage({alvo})};
 const MINE=80,MAXE=1500;let semQ=true;function acerta(r){if(!r.n){semQ=true;return}if(semQ){semQ=false;nasceu=performance.now()}if(r.precisa==null||r.n<5||performance.now()-nasceu<2500)return;const q=Math.max(MINE,Math.min(MAXE,r.precisa+35));if(q>alvo){alvo=Math.round(Math.min(MAXE,q+25,alvo+250));calmo=0;espera()}else if(q<alvo-25){if(++calmo>=10){calmo=6;alvo=Math.round(Math.max(q,alvo*(alvo>400?.7:.85)));espera()}}else calmo=0;
  if(r.precisa>500){if(++pior>=2){pior=0;manda({t:'desce',m:'atraso '+Math.round(r.precisa)})}}else pior=0}
 // Pela Cloudflare: o Direto continua na tela ate a imagem de la chegar, e volta sozinho se ela cair
 const poeS=s=>{if(fonte){fonte.disconnect();fonte=null}v.srcObject=s;volume();mostra();if(!$('tela').hidden||noSaguao)v.play().catch(()=>{})};
 function nvTira(){const eu=nv;nv=null;if(!eu)return;const on=eu.on;eu.fecha();if(!on)return;const s=new MediaStream();if(normalA?.readyState==='live')s.addTrack(normalA);const t=motor&&trilha?trilha:normalV;if(t)s.addTrack(t);poeS(s)}
 function nvFalha(eu,m){if(nv!==eu)return;console.warn('nuvem',m);nvErro++;nvNao=Date.now()+30000*nvErro;if(eu.on){eu.saindo=true;manda({t:'nuvem',ok:0});setTimeout(()=>nv===eu&&nvTira(),3500)}else{nvTira();manda({t:'nuvem',ok:0})}}
 const nvNova=pub=>{const eu=new NuvemVem(pub,()=>nvFalha(eu,'parou'),c=>manda({t:'nkey',c}),rid=>nvTroca(rid));return eu};
 let nvMuda='';async function nvTroca(rid){if(nvMuda){nvMuda=rid;return}const velha=nv;if(!velha?.on||velha.saindo)return;nvMuda=rid;const nova=nvNova(velha.pub);try{const s=await nova.abre(rid);if(nv!==velha||velha.saindo)nova.fecha();else{nova.herda(velha);nv=nova;poeS(s);setTimeout(()=>velha.fecha(),300)}}catch(e){nova.fecha();console.warn('nuvem troca',e.message)}const q=nvMuda;nvMuda='';if(nv===nova&&q!==rid)nv.camada(q)}
 function nvVe(){const quer=dentro&&!expulso&&est.filme?est.nuvem:'';if(nv&&nv.pub!==quer&&!nv.saindo){if(nv.on&&!quer&&dentro&&est.filme){const eu=nv;eu.saindo=true;setTimeout(()=>nv===eu&&nvTira(),sabe?4000:1500)}else nvTira()}
  if(!quer||nv||self.semNuvem||nvErro>3||Date.now()<nvNao||!CONTA.eu&&!self.testeN)return;const eu=nv=nvNova(quer);eu.abre(teto).then(s=>{if(nv!==eu||expulso)return eu.fecha();eu.on=true;nvErro=0;poeS(s);if(eu.teto!==teto)eu.poeTeto(teto);manda({t:'nuvem',ok:1})}).catch(e=>nvFalha(eu,e.message))}
 setInterval(nvVe,1500);addEventListener('pagehide',()=>nv?.fecha(true));$('qualS').onchange=()=>manda({t:'quer',q:$('qualS').value});self.nvV=()=>nv;self.medeN=async()=>{await nv?.mede();return nv&&{on:nv.on,h:nv.h,fps:nv.fps,rid:nv.rid,gelos:nv.geloT,perdeu:nv.perdeu,jb:Math.round(nv.jb||0),mb:nv.bytes/1e6}};
 function voltaNormal(){motor?.terminate();motor=null;chF=null;espera();if(normalV&&!nv?.on)poeV(normalV)}
 function novoVideo(ch){motor?.terminate();motor=new Worker('motor.js?v='+VERSAO);chF=ch;erros=0;alvo=120;calmo=0;nasceu=performance.now();trilha=new MediaStreamTrackGenerator({kind:'video'});const w=trilha.writable;motor.postMessage({tela:w},[w]);let pronto=false;ch.binaryType='arraybuffer';
  const eu=motor;motor.onmessage=e=>{if(motor!==eu)return;const m=e.data;if(m.total!=null)self.totalRx=m.total;if(m.ritmo)acerta(self.ritmoV=m.ritmo);if(m.cam!=null){if(self.camV!=null&&self.camV!==m.cam){semQ=true;if(alvo>300){alvo=300;espera()}}self.camV=m.cam;erros=0}if(m.lento)manda({t:'desce',m:'pc lento'});if(m.erro){console.warn('motor',m.erro);if(++erros>4)manda({t:'normal'});else manda({t:'key'})}};
  ch.onmessage=e=>{if(motor!==eu)return;eu.postMessage(e.data,[e.data]);if(!pronto){pronto=true;poeV(trilha)}};ch.onclose=()=>{if(chF===ch)voltaNormal()};espera()}
 self.medeV=()=>({alvo,som:Math.round(self.somFila||0),cam:self.camV,...self.ritmoV});
 // Casa a imagem com o som: mede quanto o som espera na fila e segura a imagem o mesmo tanto
 let fj=0,fc=0;setInterval(async()=>{if(!motor)return;let som=null;for(const pc of pcs){if(pc.connectionState!=='connected')continue;(await pc.getStats()).forEach(r=>{if(r.type==='inbound-rtp'&&r.kind==='audio'){const j=r.jitterBufferDelay||0,c=r.jitterBufferEmittedCount||0;if(c>fc&&fc)som=self.somFila=(j-fj)/(c-fc)*1000;fj=j;fc=c}})}motor?.postMessage({som})},1000);
 const pedir=async()=>{if(!vdo||expulso)return;try{vdo.stopViewing(ID)}catch{}try{await vdo.view(ID,{audio:true,video:true})}catch{}};
 async function recebidos(){if(nv?.on){await nv.mede();return nv.quadros||0}if(motor){motor.postMessage({total:1});await new Promise(r=>setTimeout(r,150));return self.totalRx||0}let n=0;for(const pc of pcs)if(pc.connectionState==='connected')(await pc.getStats()).forEach(r=>{if(r.type==='inbound-rtp'&&r.kind==='video')n=r.framesDecoded||0});return n}
 const vivo=()=>[...pcs].some(p=>['new','connected','connecting','disconnected'].includes(p.connectionState));
 const oi=()=>{if(dentro&&!expulso)manda({t:'oi',p:eu,cid,ac:CONTA.eu?.cod})};
 // Saguao: a tela acende quando tem filme passando
 // Entrou com o Discord: nome e foto ja vem prontos, mas a pessoa pode trocar
 const fotoD=async()=>{try{await corta(await(await fetch('/api/foto')).blob())}catch{}};$('fotoD').onclick=fotoD;
 document.addEventListener('conta',()=>{const c=CONTA.eu;$('fotoD').hidden=!c.temFoto;if(!dentro){if(!soMeu(eu.b,c.cod))eu.b%=BASE;fazB();if(!noSaguao)prova()}if(!localStorage.eu&&!dentro){eu.n=c.nome.slice(0,12);$('apelido').value=eu.n;if(c.temFoto&&!c.foto)fotoD().then(()=>{if(noSaguao)saguao()});else if(!noSaguao)prova()}if(c.foto&&!dentro)fetch(c.foto).then(r=>r.ok?r.blob():Promise.reject()).then(b=>reduzFoto(b,112)).then(f=>{if(!dentro){eu.f=f;if(!noSaguao)prova()}}).catch(()=>{})});
 // trocou a foto no perfil: no sofa vale a nova, a partir da proxima entrada
 document.addEventListener('cara',async e=>{const f=e.detail;try{const n=f?await reduzFoto(await(await fetch(f)).blob(),112):'';if(!dentro){eu.f=n;if(!noSaguao)prova()}}catch{}});
 noSaguao=true;
 function saguao(){if(!noSaguao)return;const n=est.gente.length,prox=programa().find(p=>p.d),t=$('telao');t.classList.toggle('acesa',ligado&&est.filme&&!contando());$('play').hidden=!ligado;t.dataset.estado=ligado?'aberta':prox?'espera':'';self.telaoMudou?.();
  if(contando()){$('tLinha').textContent='O filme já vai começar';$('tNome').textContent=est.nome||'Cinema';$('tDetalhe').textContent=n?n===1?'1 pessoa no sofá':n+' pessoas no sofá':'Chega mais, tem lugar no sofá';$('play').textContent='Entrar na sala'}
  else if(ligado&&est.filme){$('tLinha').textContent=est.pausado?'Pausado, já volta':'Passando agora';$('tNome').textContent=est.nome||'Sessão aberta';const o=tempoF();$('tDetalhe').textContent=(o?emMin(o.p)+' de '+emMin(o.d)+(n?', ':''):'')+(n?n===1?'1 pessoa assistindo':n+' pessoas assistindo':o?'':'Chega mais, tem lugar no sofá');$('play').textContent='Dar play'}
  else if(ligado){$('tLinha').textContent='A sala está aberta';$('tNome').textContent=est.nome||'Cinema';$('tDetalhe').textContent=n?n===1?'1 pessoa esperando':n+' pessoas esperando':'O filme ainda não começou';$('play').textContent='Entrar e esperar'}
  else{const q=prox&&quandoE(prox.d);$('tLinha').textContent=prox?'Próxima sessão':'Nenhuma sessão agora';$('tNome').textContent=prox?prox.titulo:'Cinema';$('tDetalhe').textContent=q?(q.dia+', '+q.h):'A tela acende quando começar'}
  senta(est.gente)}
 function vai(s){noSaguao=s;$('saguao').hidden=!s;$('espera').hidden=s;document.body.classList.toggle('nosaguao',s);document.body.classList.toggle('entrando',!s);if(s)saguao();else{prova();$('apelido').focus()}}
 // Voltar ao inicio: sai do sofa, mas continua ligado na sala; o play volta direto para o filme
 let jaFoi=false;const paraCasa=()=>{manda({t:'tchau'});dentro=false;nvTira();window.ocupado=false;if(janela)janela.close();if(document.pictureInPictureElement)document.exitPictureInPicture().catch(()=>{});if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});if(fonte){fonte.disconnect();fonte=null}v.pause();$('tela').hidden=true;$('papo').hidden=true;$('tela').classList.remove('papo');$('inicio2').hidden=true;$('entrada').hidden=false;$('lobby').hidden=false;$('titulo').textContent='Cinema';$('texto').textContent='Escolhe seu bonequinho, senta no sofá e deixa a voz rolando na Sala 1.';document.title='Cinema';vai(true)};
 $('inicio').onclick=$('inicio2').onclick=paraCasa;
 $('play').onclick=()=>{vai(false);if(jaFoi)$('entrar').click()};$('volta').onclick=()=>vai(true);pintaProg();document.addEventListener('agenda',saguao);setInterval(()=>{if(noSaguao){pintaProg();saguao()}},30000);setInterval(()=>{if(noSaguao&&ligado&&est.tp)saguao()},5000);
 let abriu=false;async function conecta(){if(abriu)return;abriu=true;
  vdo=novo();
  vdo.addEventListener('track',e=>{const t=e.detail.track;if(t.kind==='video'){normalV=t;if(motor)return mostra()}else normalA=t;if(nv?.on)return;if(!v.srcObject)v.srcObject=new MediaStream();const s=v.srcObject;s.getTracks().filter(x=>x.kind===t.kind&&x!==t).forEach(x=>s.removeTrack(x));s.addTrack(t);if(t.kind==='audio'){if(fonte){fonte.disconnect();fonte=null}volume()}mostra()});
  vdo.addEventListener('channelOpen',e=>{if(/filme/.test(e.detail.label)&&sabe)novoVideo(e.detail.channel)});
  vdo.addEventListener('dataChannelOpen',()=>{oi();});
  vdo.addEventListener('peerDisconnected',()=>{ligado=false;fotos.clear();cabF=undefined;nvTira();mostra();saguao()});
  vdo.addEventListener('dataReceived',e=>{const d=e.detail.data;if(!d||d.cinema!==1)return;
   if((d.t==='foto'||d.t==='estado')&&d.cb!==cabF){cabF=d.cb;fotos.clear()}
   if(d.t==='foto'&&Number.isInteger(d.k)){if(d.f&&fotoOk(d.f))fotos.set(d.k,d.f);else fotos.delete(d.k);return mostra()}
   if(d.t==='dentro'){meuK=d.k|0;wcUsei=!!d.wu;wcMeu=!!d.wm}if(dentro&&(X.chegou(d)||J.chegou(d)))return;
   if(d.t==='dentro'&&sabe&&!self.semUnico)return manda({t:'unico'});
   if(d.t==='viu'){self.viuMin=Number.isFinite(d.m)?Math.max(0,Math.min(900,d.m)):null;return}
   if(d.t==='wcr'){if(d.ok){wcUsei=wcMeu=true}else escreve($('msgs'),{aviso:String(d.m||'').slice(0,80)});return pintaTempo()}
   if(d.t==='teto'){teto=/^[abc]$/.test(d.q)?d.q:'a';$('qualG').hidden=!d.livre;$('qualS').value=teto;return nv?.on&&nv.poeTeto(teto)}
   if(d.t==='ocupado'){dentro=false;jaFoi=false;$('inicio2').hidden=true;window.ocupado=false;$('tela').hidden=true;$('espera').hidden=$('lobby').hidden=false;$('entrada').hidden=false;document.body.classList.add('entrando');$('titulo').textContent='Cinema';$('texto').textContent=(BONECOS[d.b]?.[0]||'Esse')+' já foi escolhido. Pega outro.';eu.b=eu.b%BASE;return prova()}
   if(d.t==='estado'){ligado=true;if(!d.v&&!window.avisou){window.avisou=1;escreve($('msgs'),{aviso:'A cabine está numa versão antiga. Quem transmite precisa atualizar a página.'})}est={nome:String(d.nome||'').slice(0,80),filme:!!d.filme,nuvem:typeof d.nuvem==='string'?d.nuvem.slice(0,80):'',tp:d.tp&&d.tp.d>0&&d.tp.d<1e5&&d.tp.p>=0?{p:+d.tp.p,d:+d.tp.d,a:!!d.tp.a,q:Date.now()}:null,wc:!!d.wc,wn:d.wn?String(d.wn.n||'').slice(0,14):'',jg:!!d.jg,com:d.com>0&&d.com<36e5?Date.now()+d.com:0,pausado:!!d.pausado,volta:d.pausado&&Number.isFinite(d.resta)?Date.now()+d.resta:0,gente:Array.isArray(d.gente)?d.gente.slice(0,40):[],ocup:Array.isArray(d.ocup)?d.ocup:[]};if(!est.pausado)wcMeu=false;if(nomeA!==est.nome){if(nomeA!==null)wcUsei=false;nomeA=est.nome}if(temaL===null&&typeof d.tema==='string'&&d.tema!==tema&&(!d.tema||TEMAS[d.tema])){tema=d.tema;eu.b=daVez(eu.b<BASE&&daVez(querB,tema)===querB?querB:eu.b,tema);fazB()}if(!dentro&&!expulso){if(!eu.f&&est.ocup.includes(eu.b))eu.b=eu.b%BASE;noSaguao?saguao():prova()}mostra();nvVe()}
   if(d.t==='msg'){const m=d.aviso?{aviso:d.aviso}:{p:comFoto(d.p),txt:d.txt};escreve($('msgs'),m);if($('papo').hidden){$('novas').textContent=++novas;$('novas').hidden=false;const p=linha(m);$('popL').append(p);while($('popL').children.length>5)$('popL').firstChild.remove();setTimeout(()=>p.classList.add('velha'),8000)}}
   if(d.t==='fora'){expulso=true;nvTira();$('tela').hidden=true;$('espera').hidden=$('lobby').hidden=false;$('titulo').textContent='Você saiu da sala';$('texto').textContent='Quem está transmitindo te tirou da sessão.';if(!$('denovo')){const b=cria('button','','Tentar de novo');b.id='denovo';b.onclick=()=>location.reload();$('texto').after(b)}v.srcObject=null;vdo.disconnect()}});
  try{await vdo.connect();await vdo.joinRoom({room:ROOM,password:sala});await pedir()}catch{if(dentro)$('texto').textContent='Não consegui conectar. Atualiza a página para tentar de novo.';return}
  setInterval(async()=>{if(ligado){const rx=await recebidos();manda({t:'saude',rx,...(nv?.on?{nv:{h:nv.h,gelo:nv.gelo}}:{})})}},4000);
  let k=0;setInterval(()=>{if(vivo()){k=0;if(!ligado)oi();return}if(ligado){ligado=false;mostra();saguao()}if(++k>=1)pedir()},2000)
 }
 $('entrar').onclick=async()=>{const n=$('apelido').value.trim();if(!n){$('apelido').focus();$('texto').textContent='Coloca um nome para entrar.';return}
  eu=limpaPessoa({...eu,n});localStorage.eu=JSON.stringify(eu);window.ocupado=true;jaFoi=true;$('inicio2').hidden=false;if(v.srcObject)volume();$('entrada').hidden=true;document.body.classList.remove('entrando');dentro=true;mostra();
  if(ligado)oi();else conecta()};
 addEventListener('pagehide',()=>manda({t:'tchau'}));
 $('pausa').onclick=()=>{manda({t:'pausa'});$('pausa').disabled=true;$('pausa').textContent='Pedido enviado';setTimeout(()=>{$('pausa').disabled=false;$('pausa').textContent='Pedir pausa'},20000)};
 const papo=x=>{$('papo').hidden=!x;$('tela').classList.toggle('papo',x);$('popL').replaceChildren();novas=0;$('novas').hidden=true;if(x){if(!TOQUE)$('txt').focus();$('msgs').scrollTop=$('msgs').scrollHeight}};$('abre').onclick=()=>papo($('papo').hidden);$('fecha').onclick=()=>papo(false);
 // Seta: abaixa os controles e eles so voltam por ela
 const baixa=x=>{$('tela').classList.toggle('baixo',x);const r=x?'Mostrar os controles':'Abaixar os controles';$('seta').title=r;$('seta').setAttribute('aria-label',r);localStorage.baixo=x?1:''};$('seta').onclick=()=>{baixa(!$('tela').classList.contains('baixo'));$('seta').blur()};baixa(!!localStorage.baixo);
 // Canto: Enter abre o campo, Enter de novo manda, Esc desiste
 $('falaR').onsubmit=e=>{e.preventDefault();const t=$('txtR').value.trim();if(t)manda({t:'msg',txt:t});$('txtR').value='';$('txtR').blur()};$('txtR').onfocus=()=>$('tela').classList.add('digita');$('txtR').onblur=()=>$('tela').classList.remove('digita');
 addEventListener('keydown',e=>{if(e.key==='Escape'&&document.activeElement===$('txtR'))$('txtR').blur();if(e.key==='Enter'&&!$('tela').hidden&&$('papo').hidden&&!/INPUT|BUTTON|SELECT/.test(document.activeElement?.tagName||'')){e.preventDefault();$('txtR').focus()}});
 $('fala').onsubmit=e=>{e.preventDefault();const t=$('txt').value.trim();if(t)manda({t:'msg',txt:t});$('txt').value=''};
 const cheia=()=>document.fullscreenElement?document.exitFullscreen():$('tela').requestFullscreen?$('tela').requestFullscreen():v.webkitEnterFullscreen?.();$('cheia').onclick=cheia;v.ondblclick=cheia;
 document.addEventListener('fullscreenchange',()=>$('cheia').textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia');
 // Janelinha: com volume e pausa dentro no Chrome e no Edge; a comum nos outros
 const DP=window.documentPictureInPicture;$('pip').hidden=!DP&&!document.pictureInPictureEnabled;
 const rotulo=x=>$('pip').textContent=x?'Voltar para a página':'Janelinha';
 async function propria(){const w=await DP.requestWindow({width:560,height:372}),d=w.document;janela=w;d.title=est.nome||'Cinema';d.documentElement.lang='pt-BR';
  const st=d.createElement('style');st.textContent='*{box-sizing:border-box;margin:0}html{color-scheme:dark}body{height:100vh;background:#000;display:flex;flex-direction:column;font:700 14px Figtree,system-ui,sans-serif;color:#FFF0DA}video{flex:1;min-height:0;width:100%;object-fit:contain;background:#000}div{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#1B0B0F}label{display:flex;align-items:center;gap:8px;flex:1;min-width:0}input{flex:1;min-width:50px;accent-color:#F0C56E}output{width:3.2em;text-align:right}button{font:inherit;color:#FFF0DA;background:#3A151B;border:0;border-radius:8px;padding:8px 11px;cursor:pointer;white-space:nowrap}button:disabled{opacity:.6}:focus-visible{outline:2px solid #FFF0DA}';
  d.head.append(st);const b=d.createElement('div'),l=d.createElement('label'),r=d.createElement('input'),o=d.createElement('output'),p=d.createElement('button');
  r.type='range';r.id='vol';r.min=0;r.max=200;r.step=5;r.value=$('vol').value;o.textContent=r.value+'%';r.oninput=()=>{$('vol').value=r.value;volume();o.textContent=r.value+'%'};
  p.id='pausa';p.textContent='Pedir pausa';p.onclick=()=>{$('pausa').click();p.disabled=true;p.textContent='Pedido enviado';setTimeout(()=>{p.disabled=false;p.textContent='Pedir pausa'},20000)};
  l.append('Volume',r,o);b.append(l,p);d.body.append(v,b);$('fora').hidden=false;rotulo(1);v.play().catch(()=>{});
  w.addEventListener('pagehide',()=>{janela=null;$('tela').prepend(v);$('fora').hidden=true;rotulo(0);if(!$('tela').hidden)v.play().catch(()=>{})})}
 $('pip').onclick=async()=>{try{if(janela)return janela.close();if(document.pictureInPictureElement)return await document.exitPictureInPicture();if(DP)await propria();else{if(document.fullscreenElement)await document.exitFullscreen();await v.requestPictureInPicture()}if(document.fullscreenElement)document.exitFullscreen()}catch{$('pip').textContent='Não deu';setTimeout(()=>rotulo(0),2000)}};
 v.addEventListener('enterpictureinpicture',()=>rotulo(1));v.addEventListener('leavepictureinpicture',()=>{rotulo(0);if(!$('tela').hidden)v.play().catch(()=>{})});
 let h;const mexeu=()=>{$('tela').classList.remove('quieto');clearTimeout(h);h=setTimeout(()=>{if(!$('reaCx').hidden||!$('papo').hidden||!$('volP').hidden||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))return mexeu();$('tela').classList.add('quieto')},TOQUE?4000:2500)};addEventListener('pointermove',mexeu);addEventListener('keydown',mexeu);
 // dedo: o primeiro toque so mostra os controles; tocar no filme com eles a mostra esconde
 let acordou=false;$('tela').addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;const t=$('tela').classList;acordou=t.contains('quieto');if(!acordou&&e.target===v){clearTimeout(h);t.add('quieto')}else mexeu()},true);$('tela').addEventListener('click',e=>{if(acordou){acordou=false;e.stopPropagation();e.preventDefault()}},true);
 addEventListener('keydown',mexeu);mexeu();vai(true);conecta()}
if($('pertoF')){$('pertoF').onclick=largar;$('perto').addEventListener('close',()=>{mao?.solta();mao=null});$('perto').addEventListener('click',e=>{if(e.target===$('perto'))largar()});document.documentElement.style.setProperty('--furos',`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 360" preserveAspectRatio="none"><path fill-rule="evenodd" d="'+FORMA+FUROS+'"/></svg>')}")`)}
iniciaRoleta();abreConta();
