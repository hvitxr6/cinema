// Roda fora da pagina (worker), para nao depender dela estar na frente.
// Dono: comprime UMA vez. Galera: descomprime e solta cada quadro na hora certa.
const PED=60000;let enc,cfg='',largura=0,altura=0,ultKey=0,rodando=false,taxa=8e6,redz=1,dec,gen,fila=[],desl=null,atraso=450,peca=[],espKey=true,cont={ent:0,sol:0,fora:0},relogio=null,pediuKey=false,base=1e15,baseAnt=1e15;const AJUSTE=0;
const agora=()=>performance.timeOrigin+performance.now();
const codecPara=(w,h)=>w*h>1280*736?'avc1.64002a':'avc1.640020';
// A placa de video so manda a receita (SPS/PPS) no primeiro quadro; quem entra depois precisa dela em todo quadro-chave
let receita=null;function comReceita(d){let ini=-1,idr=-1;for(let i=0;i+4<Math.min(d.length,4000);i++)if(d[i]===0&&d[i+1]===0&&d[i+2]===1){const n=d[i+3]&31,p=i&&d[i-1]===0?i-1:i;if(n===7&&ini<0)ini=p;if(n===5){idr=p;break}i+=3}
 if(ini>=0&&idr>ini){receita=d.slice(ini,idr);return d}if(!receita)return d;const r=new Uint8Array(receita.length+d.length);r.set(receita);r.set(d,receita.length);return r}
function sai(ch){let d=new Uint8Array(ch.byteLength);ch.copyTo(d);if(ch.type==='key')d=comReceita(d);const n=Math.ceil(d.length/PED)||1,t=ch.timestamp/1000;const ps=[];for(let i=0;i<n;i++){const c=d.subarray(i*PED,(i+1)*PED),b=new ArrayBuffer(12+c.length),v=new DataView(b);v.setUint8(0,1);v.setUint8(1,(ch.type==='key'?1:0)|(i===0?2:0)|(i===n-1?4:0));v.setUint8(2,cfg.w1080?1:0);v.setFloat64(4,t);new Uint8Array(b,12).set(c);ps.push(b)}cont.ent++;postMessage({pecas:ps,key:ch.type==='key'},ps)}
async function prepara(w,h){largura=w;altura=h;const W=Math.round(w/redz/2)*2,H=Math.round(h/redz/2)*2;const base={codec:codecPara(W,H),width:W,height:H,bitrate:taxa,framerate:60,latencyMode:'realtime',avc:{format:'annexb'}};let c=null;for(const hw of ['prefer-hardware','no-preference']){const x={...base,hardwareAcceleration:hw};if((await VideoEncoder.isConfigSupported(x).catch(()=>({}))).supported){c=x;break}}if(!c)throw Error('sem H.264');
 if(enc&&enc.state!=='closed')enc.close();enc=new VideoEncoder({output:sai,error:e=>postMessage({erro:e.message})});enc.configure(c);receita=null;cfg={...c,w1080:W*H>1280*736};ultKey=0;postMessage({modo:c.hardwareAcceleration,w:W,h:H})}
async function comprime(r){rodando=true;const l=r.getReader();let off=null;try{while(rodando){const {value:f,done}=await l.read();if(done)break;try{const w=f.displayWidth&~1,h=f.displayHeight&~1;if(w!==largura||h!==altura||!enc)await prepara(w,h);if(off===null||Math.abs(agora()*1000-(f.timestamp+off))>3e5)off=agora()*1000-f.timestamp;
  if(enc.encodeQueueSize>4){cont.fora++;continue}const t=agora(),k=pediuKey?t-ultKey>300:t-ultKey>2000;if(k){ultKey=t;pediuKey=false}const g=new VideoFrame(f,{timestamp:Math.round(f.timestamp+off),visibleRect:{x:f.visibleRect.x&~1,y:f.visibleRect.y&~1,width:Math.min(w,f.visibleRect.width&~1),height:Math.min(h,f.visibleRect.height&~1)}});enc.encode(g,{keyFrame:k});g.close()}finally{f.close()}}}catch(e){postMessage({erro:e.message})}l.cancel().catch(()=>{});if(enc&&enc.state!=='closed')enc.close();enc=null;largura=0}
// ---- galera
function abre(hd){dec=new VideoDecoder({output:f=>{fila.push(f);agenda()},error:e=>{espKey=true;dec=null;postMessage({erro:'dec '+e.message,key:1})}});dec.configure({codec:hd?'avc1.64002a':'avc1.640020',optimizeForLatency:true});dec.hd=hd}
let total=0,tempo=0;function agenda(){if(tempo||!fila.length)return;const alvo=fila[0].timestamp/1000+desl,falta=alvo-agora();tempo=setTimeout(solta,Math.max(0,falta-1))}
function solta(){tempo=0;const t=agora();while(fila.length>1&&fila[1].timestamp/1000+desl<=t){fila.shift().close();cont.fora++}if(fila.length&&fila[0].timestamp/1000+desl<=t+2){const f=fila.shift();cont.sol++;gen.write(f).catch(()=>f.close())}agenda()}
function chega(b){const v=new DataView(b);if(v.getUint8(0)!==1)return;const x=v.getUint8(1),t=v.getFloat64(4);base=Math.min(base,agora()-t);if(x&2)peca=[];peca.push(new Uint8Array(b,12));if(!(x&4))return;const key=!!(x&1);if(espKey&&!key)return;
 if(key){espKey=false;const hd=!!v.getUint8(2);if(!dec||dec.state==='closed'||dec.hd!==hd){dec&&dec.state!=='closed'&&dec.close();abre(hd)}}
 if(desl===null)desl=agora()-t+atraso;const sobra=t+desl-agora();if(sobra<20&&!relogio)desl+=60-Math.min(sobra,0);
 let d=peca[0];if(peca.length>1){d=new Uint8Array(peca.reduce((s,p)=>s+p.length,0));let o=0;for(const p of peca){d.set(p,o);o+=p.length}}peca=[];cont.ent++;total++;dec.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(t*1000),data:d}))}
onmessage=e=>{const m=e.data;if(m instanceof ArrayBuffer)return chega(m);
 if(m.comprime){taxa=m.taxa;redz=m.redz;comprime(m.comprime)}if(m.ajusta){taxa=m.taxa;redz=m.redz;largura=0}if(m.para)rodando=false;if(m.key)pediuKey=true;
 if(m.tela)gen=m.tela.getWriter();
 // som: chegada mais rapida da rede + o tempo que o som espera na fila; acompanha devagar, sem pulo
 if(m.som!=null){const b=Math.min(base,baseAnt);baseAnt=base;base=1e15;if(b<1e14){relogio=b+m.som+AJUSTE;if(desl===null||Math.abs(relogio-desl)>250)desl=relogio;else desl+=(relogio-desl)*.3}}
 if(m.limpa){fila.forEach(f=>f.close());fila=[];desl=null;relogio=null;espKey=true;peca=[];if(dec&&dec.state!=='closed')dec.close();dec=null}
 if(m.total)postMessage({total});
 if(m.conta){postMessage({conta:{...cont,fila:fila.length,desl}});cont={ent:0,sol:0,fora:0}}};
