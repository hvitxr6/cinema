const $=i=>document.getElementById(i);
const pcs=new Set(),PC=window.RTCPeerConnection;window.RTCPeerConnection=class extends PC{constructor(...a){super(...a);pcs.add(this)}};
// Som em estéreo e com boa qualidade (o padrão do navegador é voz, em mono)
for(const m of ['createOffer','createAnswer']){const o=RTCPeerConnection.prototype[m];RTCPeerConnection.prototype[m]=async function(...a){const d=await o.apply(this,a);
 const pt=(d.sdp.match(/a=rtpmap:(\d+) opus\/48000/i)||[])[1];if(!pt)return d;
 const sdp=d.sdp.replace(new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`),(t,p)=>/stereo=1/.test(p)?t:`a=fmtp:${pt} ${p};stereo=1;sprop-stereo=1;maxaveragebitrate=192000`);return {type:d.type,sdp}}}

// Nunca encolher a imagem: se faltar internet ou processador, perde quadros, nao nitidez
async function firme(pc){for(const s of pc.getSenders()){if(s.track?.kind!=='video')continue;const p=s.getParameters();if(!p.encodings?.length)continue;p.degradationPreference='maintain-resolution';p.encodings[0].scaleResolutionDownBy=1;p.encodings[0].maxFramerate=30;try{await s.setParameters(p)}catch(e){console.error('params '+e.message)}}}
// Comeca ja com boa taxa, em vez de subir devagar
const _rem=PC.prototype.setRemoteDescription;PC.prototype.setRemoteDescription=function(d,...a){if(d?.type==='answer'&&d.sdp){const v=(d.sdp.match(/m=video \d+ \S+ (\d+)/)||[])[1];if(v){const x='x-google-start-bitrate=2500',f=new RegExp(`a=fmtp:${v} ([^\\r\\n]*)`);let sdp=d.sdp;sdp=f.test(sdp)?sdp.replace(f,`a=fmtp:${v} $1;${x}`):sdp.replace(new RegExp(`(a=rtpmap:${v} [^\\r\\n]*\\r\\n)`),`$1a=fmtp:${v} ${x}\r\n`);d={type:d.type,sdp}}}return _rem.call(this,d,...a)};
const _loc=PC.prototype.setLocalDescription;PC.prototype.setLocalDescription=async function(...a){const r=await _loc.apply(this,a);await firme(this);return r};

const dono=new URLSearchParams(location.search).has('transmitir');
let sala=location.hash.slice(1).replace(/\W/g,'');
if(dono&&sala.length<12){sala=localStorage.sala||[...crypto.getRandomValues(new Uint8Array(12))].map(b=>(b%36).toString(36)).join('');localStorage.sala=sala;history.replaceState(null,'','#'+sala)}
const novo=()=>new VDONinjaSDK({password:sala,salt:'cinema',autoRecover:true,autoRelay:true,maxReconnectAttempts:50});
const ID='filme_'+sala,ROOM='cinema_'+sala;

if(dono)cabine();else if(sala.length<12){$('texto').textContent='Esse link está incompleto. Pede o link da sessão para quem vai transmitir.'}else plateia();

function cabine(){
 $('espera').hidden=true;$('sofa').remove();$('dono').hidden=false;
 const base=location.href.split(/[?#]/)[0];$('link').value=base+'#'+sala;
 if(/^(localhost|127\.)/.test(location.hostname))aviso('Você abriu a página no próprio PC. Os outros só conseguem entrar quando ela estiver publicada.');
 $('copiar').onclick=async()=>{await navigator.clipboard.writeText($('link').value);$('copiar').textContent='Copiado';setTimeout(()=>$('copiar').textContent='Copiar',1500)};
 let vdo,fluxo,ctx,timer;const gente=new Set();
 function aviso(t){$('aviso').textContent=t||'';$('aviso').hidden=!t}
 const info=para=>{try{vdo?.sendData({cinema:1,nome:$('nome').value.trim()},para)}catch{}};
 $('nome').value=localStorage.nome||'';$('nome').onchange=()=>{localStorage.nome=$('nome').value;info()};
 $('q').value=localStorage.q||'3500';$('q').onchange=()=>{localStorage.q=$('q').value;vdo?.updatePublisherMedia({videoBitrate:+$('q').value})};
 $('comecar').onclick=async()=>{aviso();let f;
  try{f=await navigator.mediaDevices.getDisplayMedia({
   video:{width:{max:1920},height:{max:1080},frameRate:{ideal:30,max:30}},
   audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,suppressLocalAudioPlayback:false,restrictOwnAudio:true},
   systemAudio:'exclude',windowAudio:'window',monitorTypeSurfaces:'exclude',selfBrowserSurface:'exclude',surfaceSwitching:'exclude'})}
  catch(e){if(e.name!=='NotAllowedError')aviso('O navegador não deixou capturar: '+e.message);return}
  const v=f.getVideoTracks()[0],a=f.getAudioTracks()[0],tipo=v.getSettings().displaySurface;
  if(tipo==='monitor'){f.getTracks().forEach(t=>t.stop());return aviso('Tela inteira leva junto o som do Discord. Escolhe a aba ou a janela do filme.')}
  if(!a){f.getTracks().forEach(t=>t.stop());return aviso('Veio sem som. Escolhe de novo e liga a opção de compartilhar o áudio, no rodapé da janelinha.')}
  await transmitir(f)};
 async function transmitir(f){fluxo=f;const v=f.getVideoTracks()[0],a=f.getAudioTracks()[0];v.contentHint='motion';if(a)a.contentHint='music';
  v.addEventListener('ended',parar);$('previa').srcObject=f;$('comecar').hidden=true;$('parar').hidden=false;if(a)medir(f);
  try{vdo=novo();
   vdo.addEventListener('dataChannelOpen',e=>info(e.detail.uuid));
   await vdo.connect();await vdo.joinRoom({room:ROOM,password:sala});
   await vdo.publish(f,{streamID:ID,room:ROOM,password:sala,media:{video:{maxBitrate:+$('q').value},audio:{maxBitrate:192}}});
   let antes=0,t0=performance.now();timer=setInterval(async()=>{let b=0,n=0;for(const pc of pcs){if(pc.connectionState!=='connected')continue;let envia=0;(await pc.getStats()).forEach(r=>{if(r.type==='outbound-rtp'){b+=r.bytesSent;envia=1}});n+=envia}
    const t=performance.now();$('envio').textContent=Math.max(0,(b-antes)*8/(t-t0)/1000).toFixed(1).replace('.',',')+' Mbps';antes=b;t0=t;$('qtd').textContent=n},2000);
   $('dono').dataset.no='ar';
  }catch(e){aviso('Não consegui conectar: '+e.message);parar()}}
 function medir(f){$('somcx').hidden=false;ctx=new AudioContext();const n=ctx.createAnalyser();n.fftSize=1024;ctx.createMediaStreamSource(new MediaStream(f.getAudioTracks())).connect(n);const d=new Float32Array(1024);
  const passo=()=>{if(!ctx)return;n.getFloatTimeDomainData(d);const r=Math.sqrt(d.reduce((s,x)=>s+x*x,0)/1024);$('nivel').style.width=Math.min(100,Math.max(0,(20*Math.log10(r+1e-6)+60)*1.9))+'%';setTimeout(passo,60)};passo()}
 async function parar(){clearInterval(timer);try{vdo?.sendData({cinema:1,fim:1})}catch{}fluxo?.getTracks().forEach(t=>t.stop());fluxo=null;ctx?.close();ctx=null;$('previa').srcObject=null;$('comecar').hidden=false;$('parar').hidden=true;$('somcx').hidden=true;$('qtd').textContent='0';$('envio').textContent='0 Mbps';delete $('dono').dataset.no;const x=vdo;vdo=null;await new Promise(r=>setTimeout(r,300));await x?.disconnect();pcs.clear()}
 $('parar').onclick=parar;addEventListener('beforeunload',e=>{if(fluxo)e.preventDefault()});
}

function plateia(){
 const v=$('filme');let vdo,nome='',vendo=false,tenta;
 $('texto').textContent='Entra, senta no sofá e deixa a conversa rolando na Sala 1.';$('entrar').hidden=false;
 const esperar=t=>{vendo=false;v.srcObject=null;$('tela').hidden=true;$('espera').hidden=false;$('sofa').style.display='';$('titulo').textContent=nome||'Cinema';$('texto').textContent=t};
 const mostrar=()=>{vendo=true;$('tela').hidden=false;$('espera').hidden=true;$('sofa').style.display='none';v.play().catch(()=>{v.muted=true;v.play();$('mudo').textContent='Ligar o som'})};
 const pedir=async()=>{if(vendo||!vdo)return;try{vdo.stopViewing(ID)}catch{}try{await vdo.view(ID,{audio:true,video:true})}catch{}};
 $('entrar').onclick=async()=>{$('entrar').hidden=true;esperar('Você entrou. O filme aparece aqui assim que começar.');
  vdo=novo();
  vdo.addEventListener('track',e=>{const t=e.detail.track;if(!v.srcObject)v.srcObject=new MediaStream();const s=v.srcObject;s.getTracks().filter(x=>x.kind===t.kind).forEach(x=>s.removeTrack(x));s.addTrack(t);if(t.kind==='video')mostrar();else if(vendo)v.play().catch(()=>{})});
  vdo.addEventListener('dataReceived',e=>{const d=e.detail.data;if(!d||d.cinema!==1)return;if(typeof d.nome==='string'){nome=d.nome.slice(0,80);$('agora').textContent=nome;document.title=nome||'Cinema'}if(d.fim)esperar('A sessão acabou. Se começar outra, ela aparece aqui sozinha.')});
  vdo.addEventListener('videoaddedtoroom',pedir);
  try{await vdo.connect();await vdo.joinRoom({room:ROOM,password:sala});await pedir()}catch(e){esperar('Não consegui conectar. Atualiza a página para tentar de novo.');$('entrar').hidden=false;return}
  let ult=0,parado=0,espera=0;tenta=setInterval(()=>{if(!vendo)return ++espera%2?0:pedir();if(v.currentTime===ult){if(++parado>=6){parado=0;esperar('A imagem parou. Reconectando...');pedir()}}else parado=0;ult=v.currentTime},2000)};
 $('mudo').onclick=()=>{v.muted=!v.muted;$('mudo').textContent=v.muted?'Ligar o som':'Sem som'};
 const cheia=()=>document.fullscreenElement?document.exitFullscreen():$('tela').requestFullscreen();$('cheia').onclick=cheia;v.ondblclick=cheia;
 document.addEventListener('fullscreenchange',()=>$('cheia').textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia');
 let h;const mexeu=()=>{$('tela').classList.remove('quieto');clearTimeout(h);h=setTimeout(()=>$('tela').classList.add('quieto'),2500)};addEventListener('pointermove',mexeu);addEventListener('keydown',mexeu);mexeu()}
