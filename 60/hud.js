// Painel da cabine: estado no alto e as abas da direita
if(NA_CABINE){const q=i=>document.getElementById(i),AB=['papo','sala','agita','ing'];let atual='papo',novas=0;
 const abre=k=>{atual=k;for(const a of AB){q('ab_'+a).setAttribute('aria-selected',a===k);q('pn_'+a).hidden=a!==k}if(k==='papo'){novas=0;q('msgsD').scrollTop=1e6}conta()};
 const conta=()=>{q('ab_papo').dataset.n=novas||'';q('ab_sala').dataset.n=q('qtd').textContent==='0'?'':q('qtd').textContent};
 for(const a of AB)q('ab_'+a).onclick=()=>abre(a);
 q('abas').onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const v=AB.filter(a=>q('ab_'+a).offsetParent),i=v[(v.indexOf(atual)+d+v.length)%v.length];abre(i);q('ab_'+i).focus()};
 new MutationObserver(m=>{if(atual!=='papo'){novas+=m.reduce((a,x)=>a+x.addedNodes.length,0);conta()}}).observe(q('msgsD'),{childList:true});new MutationObserver(conta).observe(q('qtd'),{childList:true});
 // acabou o filme: as notas chegam na aba do ingresso
 new MutationObserver(()=>{if(!q('nota').hidden)abre('ing')}).observe(q('nota'),{attributes:true,attributeFilter:['hidden']});
 const rel=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600);return (h?h+':':'')+String(Math.floor(s/60)%60).padStart(h?2:1,'0')+':'+String(s%60).padStart(2,'0')};
 const tique=()=>{const h=self.hudC||{},a=Date.now(),e=q('cbE'),c=h.conta>a,k=c?'conta':!h.filme?'fora':h.pausado?'pausa':'vivo';e.dataset.e=k;e.textContent={conta:'Começa em '+minSeg(h.conta-a),fora:'Fora do ar',pausa:'Pausado',vivo:'Ao vivo'}[k];q('cbR').textContent=h.filme&&!c?rel(a-h.ini):'';q('cbF').textContent=q('nome').value.trim()||'Cabine de projeção';const n=+q('qtd').textContent;q('cbG').textContent=n===1?'1 na sala':n+' na sala'};setInterval(tique,500);tique();
 const dono=()=>{q('abreMb').hidden=!CONTA.eu?.dono};document.addEventListener('conta',dono);dono();q('abreMb').onclick=()=>self.abreMembros();q('cbG').onclick=()=>abre('sala');abre('papo')}
