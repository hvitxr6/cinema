// Roda fora da pagina (worker), para nao depender dela estar na frente.
// Cabine: comprime UMA vez em alta. Uma segunda versao, leve, so existe enquanto alguem com internet ruim precisar.
// Galera: descomprime e solta cada quadro na hora certa, com a menor espera que a internet dela deixa.
const PED=60000,GOP=10000;const agora=()=>performance.timeOrigin+performance.now();
const codecPara=(w,h)=>w*h>1280*736?'avc1.64002a':'avc1.640020';
// ---- cabine
class Camada{constructor(id){this.id=id;this.enc=null;this.receita=null;this.ultKey=0;this.quer=true;this.w=0;this.h=0}
 // A placa de video so manda a receita (SPS/PPS) no primeiro quadro; quem entra depois precisa dela em todo quadro-chave
 comReceita(d){let ini=-1,idr=-1;for(let i=0;i+4<Math.min(d.length,4000);i++)if(d[i]===0&&d[i+1]===0&&d[i+2]===1){const n=d[i+3]&31,p=i&&d[i-1]===0?i-1:i;if(n===7&&ini<0)ini=p;if(n===5){idr=p;break}i+=3}
  if(ini>=0&&idr>ini){this.receita=d.slice(ini,idr);return d}if(!this.receita)return d;const r=new Uint8Array(this.receita.length+d.length);r.set(this.receita);r.set(d,this.receita.length);return r}
 sai(ch){let d=new Uint8Array(ch.byteLength);ch.copyTo(d);const key=ch.type==='key';if(key)d=this.comReceita(d);const n=Math.ceil(d.length/PED)||1,t=ch.timestamp/1000,ps=[];
  for(let i=0;i<n;i++){const c=d.subarray(i*PED,(i+1)*PED),b=new ArrayBuffer(12+c.length),v=new DataView(b);v.setUint8(0,1);v.setUint8(1,(key?1:0)|(i===0?2:0)|(i===n-1?4:0));v.setUint8(2,(this.hd?1:0)|(this.id<<1));v.setFloat64(4,t);new Uint8Array(b,12).set(c);ps.push(b)}postMessage({pecas:ps,key,cam:this.id,bytes:d.length},ps)}
 async prepara(w,h,taxa,redz){this.fecha();this.w=w;this.h=h;const W=Math.round(w/redz/2)*2,H=Math.round(h/redz/2)*2,base={codec:codecPara(W,H),width:W,height:H,bitrate:taxa,framerate:aj.fps||60,latencyMode:'realtime',avc:{format:'annexb'}};let c=null;
  for(const hw of ['prefer-hardware','no-preference']){const x={...base,hardwareAcceleration:hw};if((await VideoEncoder.isConfigSupported(x).catch(()=>({}))).supported){c=x;break}}if(!c)throw Error('sem H.264');
  this.enc=new VideoEncoder({output:x=>this.sai(x),error:e=>postMessage({erro:e.message})});this.enc.configure(c);this.receita=null;this.hd=W*H>1280*736;this.quer=true;this.ultKey=0;postMessage({modo:c.hardwareAcceleration,w:W,h:H,cam:this.id})}
 poe(f){if(!this.enc||this.enc.encodeQueueSize>4)return;const t=agora(),k=this.quer?t-this.ultKey>250:t-this.ultKey>GOP;if(k){this.ultKey=t;this.quer=false}this.enc.encode(f,{keyFrame:k})}
 fecha(){if(this.enc&&this.enc.state!=='closed')this.enc.close();this.enc=null;this.w=0}}
const cams=[new Camada(0),new Camada(1)];let copia=null,direto=true,aj={taxa:8e6,redz:1},leve=false,vez=0,ultF=null,ultT=0;
// a mesma imagem vai para a Cloudflare, que tem o proprio compressor
const espelha=f=>{if(!copia)return;const c=f.clone();if(copia.desiredSize<=0)return c.close();copia.write(c).catch(()=>c.close())};
setInterval(()=>{if(!ultF||agora()-ultT<700)return;ultT=agora();const g=new VideoFrame(ultF,{timestamp:Math.round(ultT*1000)});if(direto){cams[0].poe(g);if(leve)cams[1].poe(g)}espelha(g);g.close()},250);
async function comprime(r){const eu=++vez,l=r.getReader();let off=null;try{while(eu===vez){const {value:f,done}=await l.read();if(done)break;try{const w=f.displayWidth&~1,h=f.displayHeight&~1;
  if(cams[0].w!==w||cams[0].h!==h)await cams[0].prepara(w,h,aj.taxa,aj.redz);if(leve&&(cams[1].w!==w||cams[1].h!==h))await cams[1].prepara(w,h,2.2e6,Math.max(1,Math.max(w/960,h/540)));if(!leve&&cams[1].enc)cams[1].fecha();
  if(off===null||Math.abs(agora()*1000-(f.timestamp+off))>3e5)off=agora()*1000-f.timestamp;
  const g=new VideoFrame(f,{timestamp:Math.round(f.timestamp+off),visibleRect:{x:f.visibleRect.x&~1,y:f.visibleRect.y&~1,width:Math.min(w,f.visibleRect.width&~1),height:Math.min(h,f.visibleRect.height&~1)}});if(direto){cams[0].poe(g);if(leve)cams[1].poe(g)}espelha(g);ultF?.close();ultF=g;ultT=agora()}finally{f.close()}}}catch(e){postMessage({erro:e.message})}l.cancel().catch(()=>{});if(eu===vez){ultF?.close();ultF=null;cams.forEach(c=>c.fecha())}}
// Pela Cloudflare quem comprime e o navegador; aqui so garante a receita em todo quadro-chave, uma por qualidade
const trf={},trfT={};onrtctransform=e=>{const x=trf[e.transformer.options.rid]=e.transformer,por=new Map();x.readable.pipeThrough(new TransformStream({transform(f,c){if(f.type==='key'){const k=f.getMetadata().synchronizationSource;let m=por.get(k);if(!m)por.set(k,m=new Camada(9));const d=new Uint8Array(f.data),n=m.comReceita(d);if(n!==d)f.data=n.buffer}c.enqueue(f)}})).pipeTo(x.writable).catch(()=>{})};
// ---- galera
let dec=null,camD=-1,gen=null,fila=[],desl=null,peca=[],espKey=true,tempo=0,total=0,base=1e15,baseAnt=1e15,atrasos=[],alvo=120,semSom=0,mostrou=0,lento=0;
function abre(hd,cam){const velho=dec;if(velho&&velho.state==='configured')velho.flush().catch(()=>{}).then(()=>velho.state!=='closed'&&velho.close());
 const d=new VideoDecoder({output:f=>{let i=fila.length;while(i&&fila[i-1].timestamp>f.timestamp)i--;fila.splice(i,0,f);clearTimeout(tempo);tempo=0;agenda()},error:e=>{if(dec===d){espKey=true;dec=null}postMessage({erro:'dec '+e.message,key:1})}});
 d.configure({codec:hd?'avc1.64002a':'avc1.640020',optimizeForLatency:true});dec=d;dec.hd=hd;camD=cam;postMessage({cam})}
function agenda(){if(tempo||!fila.length)return;tempo=setTimeout(solta,Math.max(0,fila[0].timestamp/1000+desl-agora()-1))}
function solta(){tempo=0;const t=agora();while(fila.length>1&&fila[1].timestamp/1000+desl<=t)fila.shift().close();if(fila.length&&fila[0].timestamp/1000+desl<=t+2){const f=fila.shift();mostrou++;gen.write(f).catch(()=>f.close())}agenda()}
function chega(b){const v=new DataView(b);if(v.getUint8(0)!==1)return;const x=v.getUint8(1),m=v.getUint8(2),t=v.getFloat64(4),a=agora();base=Math.min(base,a-t);if(x&2)peca=[];peca.push(new Uint8Array(b,12));if(!(x&4))return;
 const key=!!(x&1),hd=!!(m&1),cam=m>>1;if(espKey&&!key)return;if(key){espKey=false;if(!dec||dec.state==='closed'||dec.hd!==hd||camD!==cam)abre(hd,cam)}
 // quanto este quadro demorou alem do mais rapido: e isso que a espera precisa cobrir
 atrasos.push(a-t-Math.min(base,baseAnt));if(desl===null)desl=a-t+alvo;
 let d=peca[0];if(peca.length>1){d=new Uint8Array(peca.reduce((s,p)=>s+p.length,0));let o=0;for(const p of peca){d.set(p,o);o+=p.length}}peca=[];total++;
 if(dec.decodeQueueSize>12){if(++lento===30)postMessage({lento:1})}else lento=0;dec.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(t*1000),data:d}))}
// uma vez por segundo: casa a imagem com o som (chegada mais rapida da rede + o tempo que o som espera) e conta quanta espera foi preciso
function ritmo(som){const b=Math.min(base,baseAnt);baseAnt=base;base=1e15;semSom=som==null?semSom+1:0;if(b<1e14&&(som!=null||semSom>2)){const r=b+(som??alvo);if(desl===null||Math.abs(r-desl)>400)desl=r;else desl+=(r-desl)*.35}
 const o=atrasos.sort((x,y)=>x-y),n=o.length;postMessage({ritmo:{precisa:n?o[Math.max(0,n-1-(n>40?1:0))]:null,n,mostrou,fila:fila.length}});atrasos=[];mostrou=0}
onmessage=e=>{const m=e.data;if(m instanceof ArrayBuffer)return chega(m);
 if(m.comprime){aj={taxa:m.taxa,redz:m.redz,fps:m.fps};comprime(m.comprime)}if(m.ajusta){aj={taxa:m.taxa,redz:m.redz,fps:m.fps};cams[0].w=cams[1].w=0}if(m.para){vez++;ultF?.close();ultF=null;cams.forEach(c=>c.fecha())}if(m.nvKey&&trf[m.nvKey]&&!(agora()-trfT[m.nvKey]<700)){trfT[m.nvKey]=agora();trf[m.nvKey].generateKeyFrame?.().catch(e=>postMessage({aviso:e.message}))}if(m.leve!=null)leve=m.leve;if('copia' in m){copia?.close().catch(()=>{});copia=m.copia?m.copia.getWriter():null}if(m.direto!=null)direto=m.direto;if(m.key!=null)cams[m.key].quer=true;
 if(m.tela)gen=m.tela.getWriter();if(m.alvo)alvo=m.alvo;if('som' in m)ritmo(m.som);if(m.total)postMessage({total});
 if(m.limpa){fila.forEach(f=>f.close());fila=[];desl=null;espKey=true;peca=[];atrasos=[];base=baseAnt=1e15;if(dec&&dec.state!=='closed')dec.close();dec=null}};
