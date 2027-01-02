// Conta pelo Discord. Sem servidor (ou no endereco antigo) tudo continua funcionando como antes.
const CONTA={eu:null,pronta:false},temHash=location.hash.length>12;
async function api(c,o={}){const r=await fetch('/api/'+c,{credentials:'same-origin',...o});if(!r.ok)throw Error(r.status);return r.json()}
const AVISO_L={ok:'',banido:'O dono do cinema bloqueou a sua entrada.',cancelou:'Você não terminou de entrar. É só tentar de novo.',cargo:'Para entrar aqui você precisa do cargo de espectador no nosso servidor do Discord. Pede para quem cuida do servidor e tenta de novo.',fora:'Essa conta não está no nosso servidor do Discord. Entra nele primeiro, ou usa outra conta.',dono:'Essa chave não vale para esta conta.',secret:'O Discord recusou a senha do aplicativo. Quem cuida do site precisa trocar o secret na Cloudflare.',erro:'Não deu para entrar agora. Tenta de novo daqui a pouco.'};
// Corta no meio e reduz; refazer a imagem tambem apaga local e outros dados da foto
async function reduzFoto(a,lado=160){const i=await createImageBitmap(a),l=Math.min(i.width,i.height),c=document.createElement('canvas');c.width=c.height=lado;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,lado,lado);x.drawImage(i,(i.width-l)/2,(i.height-l)/2,l,l,0,0,lado,lado);for(const q of [.85,.72,.58,.42,.3]){const f=c.toDataURL('image/jpeg',q);if(fotoOk(f))return f}throw Error('foto')}
async function poeCara(img){const r=await api('cara',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({img})});if(r.erro)throw Error(r.erro);CONTA.eu.foto=r.foto;document.dispatchEvent(new CustomEvent('cara',{detail:img}));return r.foto}
async function abreConta(){let d;try{d=await api('eu')}catch{document.dispatchEvent(new Event('semapi'));return}
 const q=new URLSearchParams(location.search),m=q.get('login');if(m){q.delete('login');history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)}
 CONTA.pronta=true;CONTA.eu=d.eu;const cx=document.getElementById('conta');if(cx){cx.hidden=false;pintaConta(m)}
 if(!d.eu){document.dispatchEvent(new Event('semlogin'));if(!temHash)document.dispatchEvent(new Event('semconta'));return}
 if(d.sala&&!temHash&&sessionStorage.sala!==d.sala){sessionStorage.sala=d.sala;location.replace(location.pathname+location.search);return}
 // logado, o endereco fica limpo: o codigo vem da conta
 if(temHash&&location.hash.slice(1)===d.sala){sessionStorage.sala=d.sala;history.replaceState(null,'',location.pathname+location.search)}
 document.dispatchEvent(new Event('conta'));junta().then(()=>setInterval(()=>{if((localStorage.ingressos||'[]')!==CONTA.ult)junta()},4000))}
// Junta os ingressos deste navegador com os da conta
async function junta(){if(CONTA.indo)return;CONTA.indo=true;try{const loc=JSON.parse(localStorage.ingressos||'[]'),srv=await api('ingressos',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(loc.map(t=>({...t,p:{n:t.p?.n,b:t.p?.b,c:t.p?.c}})))}),agora=JSON.parse(localStorage.ingressos||'[]'),por=new Map(agora.map(t=>[t.id,t]));
  for(const s of srv){if(s.tirado){por.delete(s.id);continue}const l=por.get(s.id);por.set(s.id,l?{...(s.turma>l.turma?{...l,...s}:{...s,...l,cod:s.cod}),carimbos:[...new Set([...(l.carimbos||[]),...(s.carimbos||[])])].slice(0,6)}:s)}const l=[...por.values()],k=t=>t.data.split('/').reverse().join('')+t.hora;l.sort((a,b)=>k(a)<k(b)?-1:1);
  localStorage.ingressos=CONTA.ult=JSON.stringify(l);if(typeof contaIngressos==='function')contaIngressos()}catch(e){CONTA.ult=localStorage.ingressos||'[]';setTimeout(()=>CONTA.ult=null,30000)}CONTA.indo=false}
function pintaConta(m){const cx=document.getElementById('conta'),e=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n};cx.replaceChildren();const av=AVISO_L[m];if(av){const p=e('p','erroL',av);p.setAttribute('role','alert');cx.append(p)}
 if(!CONTA.eu){const b=e('a','entraD');b.href='/api/entrar';b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M19.3 5.3A17 17 0 0 0 15 4l-.5 1a15 15 0 0 0-5 0L9 4a17 17 0 0 0-4.300 1.300C2 9.400 1.200 13.300 1.600 17.200A17 17 0 0 0 6.800 19.800l1.100-1.800-1.700-.8.4-.3a12 12 0 0 0 10.800 0l.4.3-1.700.8 1.100 1.800a17 17 0 0 0 5.200-2.600c.5-4.500-.8-8.400-3.100-11.900ZM8.500 14.800c-1 0-1.800-.9-1.800-2.100s.8-2.100 1.800-2.100 1.900 1 1.800 2.100c0 1.200-.8 2.100-1.800 2.100Zm7 0c-1 0-1.800-.9-1.800-2.100s.8-2.100 1.800-2.100 1.900 1 1.800 2.100c0 1.200-.8 2.100-1.800 2.100Z"/></svg>';b.append('Entrar com o Discord');cx.append(b,e('small','','Só quem é do servidor entra. Guardamos seu nome, sua foto e seus ingressos.'));return}
 // logado: um cartao so, que abre o perfil. Sair e apagar ficam la dentro, em Configuracoes
 const c=CONTA.eu,b=e('button','euC');b.type='button';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label','Abrir meu perfil');const n=e('span','euN');n.append(e('b','',c.nome),e('small','euT',c.titulo));
 // o mesmo bonequinho do perfil; trocou, muda aqui na hora
 const s=[...c.nome].reduce((a,x)=>a+x.charCodeAt(0),0),cara=x=>{const f=figura(limpaPessoa({n:c.nome,b:x.b,c:x.c}));if(c.foto)f.innerHTML=boneco({c:x.c,f:c.foto});ult=x;b.querySelector('.i')?.remove();b.prepend(f)};let ult;document.addEventListener('cara',()=>cara(ult));cara(c.boneco||{b:s%12,c:s%8});document.addEventListener('boneco',()=>{try{cara(JSON.parse(localStorage.eu))}catch{}});
 const p=e('span','euP');p.append(e('b','',String(c.pontos||0)),e('small','',c.pontos===1?'ponto':'pontos'));b.append(n,p);b.onclick=()=>self.abrePerfil?.();cx.classList.add('dentro');cx.append(b);
 if(c.cabine){const k=e('a','cabA','Abrir a cabine'),w=e('div','cabL');k.href=location.pathname+'cabine';w.append(k);if(c.dono){const m=e('button','','Membros');m.type='button';m.onclick=()=>self.abreMembros();w.append(m)}cx.append(w)}}
const saiConta=async()=>{await junta();await api('sair',{method:'POST'});localStorage.removeItem('ingressos');sessionStorage.removeItem('sala');location.href=location.pathname};
const apagaConta=async()=>{await api('conta',{method:'DELETE'});localStorage.removeItem('ingressos');sessionStorage.removeItem('sala');location.href=location.pathname};

// sem menu do botao direito, como no Discord; nos campos de texto continua, para colar. E so aparencia: o que importa e conferido no servidor
addEventListener('contextmenu',e=>{if(!e.target.closest?.('input,textarea,[contenteditable]'))e.preventDefault()});

// Sons do site: feitos aqui no navegador, nada gravado (o da contagem da Globo e protegido). So tocam depois do primeiro clique, como o navegador exige, e seguem o volume de cada um: volume 0 deixa mudo
self.som=(()=>{let c=null,ruido=null;const liga=()=>{try{c=c||new (self.AudioContext||self.webkitAudioContext)();if(c.state==='suspended')c.resume().catch(()=>{})}catch{}};addEventListener('pointerdown',liga,true);addEventListener('keydown',liga,true);
 const vol=()=>{if(localStorage.semSom==='1')return 0;const v=+(localStorage.vol??100);return Number.isFinite(v)?Math.max(0,Math.min(1,v/100)):1},pronto=()=>!!c&&c.state==='running'&&vol()>0;
 const saida=()=>{const v=c.createGain();v.gain.value=vol()*.9;v.connect(c.destination);return v};
 const tom=(f,ini,dur,g,tipo='sine',f2)=>{const o=c.createOscillator(),e=c.createGain(),t=c.currentTime+ini;o.type=tipo;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.006);e.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(e).connect(saida());o.start(t);o.stop(t+dur+.03)};
 const buf=()=>{if(!ruido){ruido=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return ruido};
 const chiado=(ini,dur,g,tipo,f1,f2,q=1)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain(),t=c.currentTime+ini;s.buffer=buf();b.type=tipo;b.Q.value=q;b.frequency.setValueAtTime(f1,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+Math.min(.015,dur/4));e.gain.exponentialRampToValueAtTime(.0005,t+dur);s.connect(b).connect(e).connect(saida());s.start(t,Math.random()*.4);s.stop(t+dur+.03)};
 const faz=f=>(...a)=>{if(!pronto())return false;try{f(...a);return true}catch{return false}};
 return {ok:pronto,
  bip:faz(n=>{const f=n<=3?1245:932;tom(f,0,.13,.2,'triangle');tom(f*2,0,.06,.05)}),
  vai:faz(()=>{for(const f of [1047,1319,1568])tom(f,0,.65,.11,'triangle');tom(2093,.02,.5,.05)}),
  tique:faz(()=>{chiado(0,.028,.32,'bandpass',3200,0,5);tom(1900,0,.018,.04,'square')}),
  ganhou:faz(()=>{[523,659,784,1047].forEach((f,i)=>tom(f,i*.085,.32,.12,'triangle'));tom(1568,.34,.5,.07)}),
  // drop raro ao ganhar o ingresso: brilho subindo, arpejo, sino e estrelinhas. O dourado ganha um coral por baixo
  raro:faz(ouro=>{chiado(0,.55,.12,'bandpass',600,5200,1.2);[1319,1661,1976,2637,3322].forEach((f,i)=>tom(f,i*.065,.36,.09,'triangle'));
   for(const [f,ini] of [[1568,.38],[2349,.56]])for(const [k,g] of [[1,.12],[2.76,.045],[5.4,.02]])tom(f*k,ini,1.7/k**.3,g);
   for(let i=0;i<(ouro?14:8);i++)tom(3000+Math.random()*2200,.5+i*(ouro?.09:.12)+Math.random()*.04,.09,.03);
   if(ouro){for(const f of [659,831,988])tom(f,.32,1.9,.05);tom(3951,.9,1.2,.03);chiado(.3,1.4,.05,'highpass',6000,9000,.7)}}),
  lanca:faz(()=>chiado(0,.66,.16,'bandpass',420,2600,1.4)),
  splat:faz(()=>{tom(150,0,.28,.5,'sine',48);chiado(0,.32,.42,'lowpass',2800,380,.8);chiado(.07,.2,.18,'bandpass',1100,260,2.5);chiado(.16,.12,.1,'bandpass',700,200,3)})}})();
