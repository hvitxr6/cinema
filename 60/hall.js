// Hall da Fama: media das notas da turma. Podio so com duas notas ou mais
{const q=i=>document.getElementById(i),dec=x=>(Math.round(x*10)/10).toFixed(1).replace('.',',');
 const quadro=p=>{const f=cria('div','hlQ');if(p.flyer){const i=cria('img');i.src=p.flyer;i.alt='';i.loading='lazy';i.onerror=()=>{f.replaceChildren(semF(p))};f.append(i)}else f.append(semF(p));return f},semF=p=>{const s=cria('div','hlS');s.innerHTML=`<svg viewBox="0 0 100 100" fill="#F0C56E" aria-hidden="true">${MARCA_I}</svg>`;s.append(cria('b','',p.titulo));return s};
 const nota=p=>{const d=cria('div','hlN');d.append(cria('strong','',dec(p.m)),cria('span','',p.n===1?'1 nota':p.n+' notas'));return d};
 async function abre(){q('hlP').replaceChildren();q('hlL').replaceChildren();q('hlV').textContent='Carregando';if(!q('hall').open)q('hall').showModal();let l;try{l=await api('hall')}catch{q('hlV').textContent='Não deu para carregar agora. Tenta de novo.';return}
  const pod=l.filter(p=>p.n>1).slice(0,3),resto=l.filter(p=>!pod.includes(p));q('hlV').textContent=!l.length?'Ainda não tem filme com nota. Depois da próxima sessão, aparece aqui.':pod.length?'':'O pódio abre quando um filme tiver pelo menos 2 notas.';
  pod.forEach((p,i)=>{const li=cria('li','hl'+(i+1));li.append(quadro(p),cria('span','hlO',(i+1)+'º'),cria('b','',p.titulo),nota(p));q('hlP').append(li)});
  resto.forEach((p,i)=>{const li=cria('li'),d=cria('div');d.append(cria('b','',p.titulo),cria('small','',p.data));li.append(cria('span','hlO',p.n>1?(pod.length+i+1)+'º':''),d,nota(p));q('hlL').append(li)})}
 if(!NA_CABINE){q('abreHall').onclick=abre;q('hlX').onclick=()=>q('hall').close();q('hall').onclick=e=>{if(e.target===q('hall'))q('hall').close()};document.addEventListener('conta',()=>q('abreHall').hidden=false)}}
