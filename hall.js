// Hall da Fama: media das notas da turma. Podio so com duas notas ou mais
{const q=i=>document.getElementById(i),dec=x=>(Math.round(x*10)/10).toFixed(1).replace('.',',');
 // a foto daqui e propria, diferente do flyer. Sem foto, a arte do tema
 const arte=p=>{const s=cria('div','capaA');s.innerHTML=capaArte(p.titulo);return s};
 const quadro=p=>{const f=cria('div','hlQ');if(p.foto){const i=cria('img');i.src=p.foto;i.alt='';i.loading='lazy';i.onerror=()=>f.replaceChildren(arte(p));f.append(i)}else f.append(arte(p));return f};
 // so o dono: por, trocar e tirar
 let qual=null;const troca=async(p,img)=>{q('hlV').textContent='Salvando a foto';try{const r=await api('hall',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({titulo:p.titulo,img})});if(r.erro)throw 0;await abre()}catch{q('hlV').textContent='A foto não foi. Tenta de novo.'}};
 const botoes=p=>{const d=cria('div','hlB');if(!CONTA.eu?.dono)return d;const b=(t,f)=>{const x=cria('button','hlF',t);x.type='button';x.setAttribute('aria-label',t+' de '+p.titulo);x.onclick=f;d.append(x)};b(p.foto?'Trocar foto':'Pôr foto',()=>{qual=p;q('hlI').click()});if(p.foto)b('Tirar foto',()=>troca(p,''));return d};
 const nota=p=>{const d=cria('div','hlN');d.append(cria('strong','',dec(p.m)),cria('span','',p.n===1?'1 nota':p.n+' notas'));return d};
 async function abre(){q('hlP').replaceChildren();q('hlL').replaceChildren();q('hlV').textContent='Carregando';if(!q('hall').open)q('hall').showModal();let l;try{l=await api('hall')}catch{q('hlV').textContent='Não deu para carregar agora. Tenta de novo.';return}
  const pod=l.filter(p=>p.n>1).slice(0,3),resto=l.filter(p=>!pod.includes(p));q('hlV').textContent=!l.length?'Ainda não tem filme com nota. Depois da próxima sessão, aparece aqui.':pod.length?'':'O pódio abre quando um filme tiver pelo menos 2 notas.';
  pod.forEach((p,i)=>{const li=cria('li','hl'+(i+1));li.append(quadro(p),cria('span','hlO',(i+1)+'º'),cria('b','',p.titulo),nota(p),botoes(p));q('hlP').append(li)});
  resto.forEach((p,i)=>{const li=cria('li'),d=cria('div');d.append(cria('b','',p.titulo),cria('small','',p.data),botoes(p));li.append(cria('span','hlO',p.n>1?(pod.length+i+1)+'º':''),quadro(p),d,nota(p));q('hlL').append(li)})}
 if(!NA_CABINE){q('abreHall').onclick=abre;q('hlI').onchange=async e=>{const f=e.target.files[0],p=qual;e.target.value='';if(!f||!p)return;let u;try{u=await self.encolhe(f,900,420000)}catch{q('hlV').textContent='Não consegui abrir essa imagem.';return}troca(p,u)};q('hlX').onclick=()=>q('hall').close();q('hall').onclick=e=>{if(e.target===q('hall'))q('hall').close()};document.addEventListener('conta',()=>q('abreHall').hidden=false)}}
