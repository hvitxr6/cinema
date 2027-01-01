const NA_CABINE=new URLSearchParams(location.search).has('transmitir')||/\/cabine$/.test(location.pathname);
const TOQUE=matchMedia('(pointer:coarse)').matches;if(TOQUE)document.querySelector('#perto>p').textContent='Arrasta para girar e toca para virar';
// Programacao do saguao. Horario de Brasilia. Sem "quando" = ainda sem dia.
const PROGRAMACAO=[
 {quando:'2027-01-01T20:30:00-03:00',titulo:'Harry Potter',info:'Episódio 2: O Chapéu Seletor',dura:'1h06',generos:'Fantasia, aventura e drama',flyer:'/flyers/harry-potter-ep2.jpg',cor:'#F0C56E'},
 {titulo:'Duna',info:'Filme, parte 1',dura:'2h35',cor:'#E8A15B'},
 {titulo:'A Odisseia',info:'Filme, Christopher Nolan',cor:'#7FB4E0'}];
