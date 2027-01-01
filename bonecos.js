// Turma do sofá: silhuetas de costas, viewBox 0 0 100 100
const OMBRO='<path d="M18 100C18 80 32 74 43 71V60H57V71C68 74 82 80 82 100Z"/>',CARA='<ellipse cx="50" cy="42" rx="22" ry="25"/>',ORELHA='<circle cx="28" cy="45" r="5"/><circle cx="72" cy="45" r="5"/>';
const BONECOS=[
['Topete',OMBRO+CARA+ORELHA+'<path d="M29 36C28 18 40 14 48 15C49 9 56 7 61 9C57 11 57 14 59 16C68 19 72 27 71 38Z"/>'],
['Liso',OMBRO+'<path d="M24 78C22 44 22 14 50 14S78 44 76 78Z"/>'],
['Cachos',OMBRO+'<circle cx="50" cy="42" r="26"/><circle cx="28" cy="38" r="12"/><circle cx="72" cy="38" r="12"/><circle cx="36" cy="22" r="12"/><circle cx="64" cy="22" r="12"/><circle cx="50" cy="16" r="11"/><circle cx="30" cy="55" r="11"/><circle cx="70" cy="55" r="11"/>'],
['Coque',OMBRO+CARA+ORELHA+'<circle cx="50" cy="13" r="11"/>'],
['Boné',OMBRO+CARA+ORELHA+'<path d="M27 40C27 20 37 13 50 13S73 20 73 40Z"/><path d="M32 41H68Q66 52 50 52T32 41Z" class="d"/>'],
['Tranças',OMBRO+CARA+'<path d="M28 44C26 20 38 14 50 14S74 20 72 44L79 74Q75 81 70 76L66 52H34L30 76Q25 81 21 74Z"/>'],
['Gato','<path d="M20 100C20 78 34 68 50 68S80 78 80 100Z"/><path d="M24 42V13Q24 7 29 11L41 21Q50 18 59 21L71 11Q76 7 76 13V42C76 58 64 66 50 66S24 58 24 42Z"/>'],
['Coelho','<path d="M20 100C20 78 34 70 50 70S80 78 80 100Z"/><ellipse cx="50" cy="50" rx="24" ry="21"/><path d="M33 40C24 22 27 2 34 2S45 18 45 36ZM67 40C76 22 73 2 66 2S55 18 55 36Z"/>'],
['Urso','<path d="M18 100C18 78 32 70 50 70S82 78 82 100Z"/><circle cx="50" cy="45" r="26"/><circle cx="29" cy="24" r="11"/><circle cx="71" cy="24" r="11"/>'],
['Fantasma','<path d="M22 100V46C22 24 34 12 50 12S78 24 78 46V100L68 91L59 100L50 91L41 100L32 91Z" class="c"/><ellipse cx="41" cy="44" rx="4" ry="6"/><ellipse cx="59" cy="44" rx="4" ry="6"/>'],
['Robô',OMBRO+'<rect x="25" y="22" width="50" height="42" rx="9"/><rect x="47.500" y="8" width="5" height="16"/><circle cx="50" cy="8" r="6"/><rect x="18" y="35" width="7" height="16" rx="3"/><rect x="75" y="35" width="7" height="16" rx="3"/>'],
['Bruxo',OMBRO+CARA+'<path d="M12 41C28 34 34 30 36 24C40 12 50 2 66 5C60 9 62 15 65 25C67 31 74 35 88 41C76 49 24 49 12 41Z"/>']];
const CORES=['#E8404A','#F08A3C','#F0C56E','#5BB974','#3FB3B3','#5A9BE8','#9A7BE0','#E07BB0','#FFFFFF'];
// o branco e so do dono: o servidor confere, o sorteio nao cai nele e a cabine nao aceita de convidado
const NC=CORES.length-1,BRANCO=NC;
const qualB=b=>{b=Math.abs(b|0)%BONECOS.length;return BONECOS[b]?b:b%12};
const limpaPessoa=p=>({n:String(p?.n??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').trim().slice(0,12)||'Sem nome',b:qualB(p?.b),c:Math.abs(p?.c|0)%CORES.length,f:fotoOk(p?.f)?p.f:''});
// So imagem pequena, feita aqui mesmo pelo navegador da pessoa
const fotoOk=f=>typeof f==='string'&&f.length<16000&&/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
let _uid=0;const unico=s=>{if(!s.includes('url(#'))return s;const u='_'+(++_uid);return s.replace(/(id="|url\(#)(\w+)/g,(m,a,b)=>a+b+u)}; // cada desenho com seus proprios recortes
// alem da foto pequena, aceita a foto do perfil guardada no proprio site
const caraOk=f=>typeof f==='string'&&/^\/api\/cara\/[0-9a-f]{16}\?[0-9a-z]+$/.test(f);
const boneco=(p,disco=true)=>p.f&&(fotoOk(p.f)||caraOk(p.f))?`<img class="bon foto" alt="" src="${p.f}" style="border-color:${CORES[p.c]}">`:`<svg viewBox="0 0 100 100" class="bon${disco?' disco':''}${p.c===BRANCO?' br':''}" aria-hidden="true">${disco?`<rect width="100" height="100" fill="${CORES[p.c]}"/><g transform="${(BONECOS[p.b]||BONECOS[0])[3]||'translate(5 13) scale(.9)'}">`:`<g transform="${BONECOS[p.b][2]||''}">`}${unico(BONECOS[p.b][1])}</g></svg>`;
