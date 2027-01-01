// Conta pelo Discord. Sem servidor (ou no endereco antigo) tudo continua funcionando como antes.
const CONTA={eu:null,pronta:false},temHash=location.hash.length>12;
async function api(c,o={}){const r=await fetch('/api/'+c,{credentials:'same-origin',...o});if(!r.ok)throw Error(r.status);return r.json()}
const AVISO_L={ok:'',banido:'O dono do cinema bloqueou a sua entrada.',cancelou:'Você não terminou de entrar. É só tentar de novo.',fora:'Essa conta não está no nosso servidor do Discord. Entra nele primeiro, ou usa outra conta.',dono:'Essa chave não vale para esta conta.',secret:'O Discord recusou a senha do aplicativo. Quem cuida do site precisa trocar o secret na Cloudflare.',erro:'Não deu para entrar agora. Tenta de novo daqui a pouco.'};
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
  for(const s of srv){const l=por.get(s.id);por.set(s.id,l?{...s,...l,cod:s.cod}:s)}const l=[...por.values()],k=t=>t.data.split('/').reverse().join('')+t.hora;l.sort((a,b)=>k(a)<k(b)?-1:1);
  localStorage.ingressos=CONTA.ult=JSON.stringify(l);if(typeof contaIngressos==='function')contaIngressos()}catch(e){CONTA.ult=localStorage.ingressos||'[]';setTimeout(()=>CONTA.ult=null,30000)}CONTA.indo=false}
function pintaConta(m){const cx=document.getElementById('conta'),e=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n};cx.replaceChildren();const av=AVISO_L[m];if(av){const p=e('p','erroL',av);p.setAttribute('role','alert');cx.append(p)}
 if(!CONTA.eu){const b=e('a','entraD');b.href='/api/entrar';b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M19.3 5.3A17 17 0 0 0 15 4l-.5 1a15 15 0 0 0-5 0L9 4a17 17 0 0 0-4.300 1.300C2 9.400 1.200 13.300 1.600 17.200A17 17 0 0 0 6.800 19.800l1.100-1.800-1.700-.8.4-.3a12 12 0 0 0 10.800 0l.4.3-1.700.8 1.100 1.800a17 17 0 0 0 5.200-2.600c.5-4.500-.8-8.400-3.100-11.900ZM8.500 14.800c-1 0-1.800-.9-1.800-2.100s.8-2.100 1.800-2.100 1.900 1 1.800 2.100c0 1.200-.8 2.100-1.800 2.100Zm7 0c-1 0-1.800-.9-1.800-2.100s.8-2.100 1.800-2.100 1.900 1 1.800 2.100c0 1.200-.8 2.100-1.800 2.100Z"/></svg>';b.append('Entrar com o Discord');cx.append(b,e('small','','Só quem é do servidor entra. Guardamos seu nome, sua foto e seus ingressos.'));return}
 // logado: um cartao so, que abre o perfil. Sair e apagar ficam la dentro, em Configuracoes
 const c=CONTA.eu,b=e('button','euC');b.type='button';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label','Abrir meu perfil');const n=e('span','euN');n.append(e('b','',c.nome),e('small','euT',c.titulo));
 // o mesmo bonequinho do perfil; trocou, muda aqui na hora
 const s=[...c.nome].reduce((a,x)=>a+x.charCodeAt(0),0),cara=x=>{const f=figura(limpaPessoa({n:c.nome,b:x.b,c:x.c,f:''}));b.querySelector('.i')?.remove();b.prepend(f)};cara(c.boneco||{b:s%12,c:s%8});document.addEventListener('boneco',()=>{try{cara(JSON.parse(localStorage.eu))}catch{}});
 const p=e('span','euP');p.append(e('b','',String(c.pontos||0)),e('small','',c.pontos===1?'ponto':'pontos'));b.append(n,p);b.onclick=()=>self.abrePerfil?.();cx.classList.add('dentro');cx.append(b);
 if(c.cabine){const k=e('a','cabA','Abrir a cabine'),w=e('div','cabL');k.href=location.pathname+'cabine';w.append(k);if(c.dono){const m=e('button','','Membros');m.type='button';m.onclick=()=>self.abreMembros();w.append(m)}cx.append(w)}}
const saiConta=async()=>{await junta();await api('sair',{method:'POST'});localStorage.removeItem('ingressos');sessionStorage.removeItem('sala');location.href=location.pathname};
const apagaConta=async()=>{await api('conta',{method:'DELETE'});localStorage.removeItem('ingressos');sessionStorage.removeItem('sala');location.href=location.pathname};
