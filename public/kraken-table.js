const kinds=['empty','signal','noise'];
const names={empty:'빈 상자',signal:'보물 상자',noise:'크라켄',crew:'시민팀',shadow:'마피아팀'};
const mission={crew:'크라켄이 깨어나기 전에 보물 상자를 모두 찾으세요.',shadow:'보물 상자가 모두 열리기 전에 크라켄을 깨우거나 마지막 라운드까지 버티세요.'};
const mafiaNumbers={4:'1명',5:'1명 또는 2명',6:'2명',7:'2명 또는 3명',8:'3명'};
const art=(type)=>kinds.includes(type)?'/card-'+type+'.webp':'/kraken-'+type+'.webp';
function picture(type){
  const img=document.createElement('img');img.src=art(type);img.alt='';img.decoding='async';return img;
}
function mafiaLine(r){return '이번 판 마피아는 '+mafiaNumbers[r.players.length]+'입니다.';}
function tiles(el,values,className){
  const row=el('div',undefined,'cargo-counts '+className);
  for(const kind of kinds){
    const tile=el('div',undefined,'cargo-tile');
    tile.append(picture(kind),el('span',names[kind]),el('strong',values.filter(v=>v===kind).length+'장'));
    row.append(tile);
  }
  return row;
}
function roleCard(el,r){
  const role=el('div',undefined,'identity '+r.role);
  const copy=el('div');copy.append(el('small','내 비밀 역할'),el('strong',names[r.role]),el('p',mission[r.role]));
  role.append(picture(r.role),copy);return role;
}
function endText(r){
  if(r.log.at(-1)?.kind==='noise'&&r.winner==='shadow')return '크라켄이 깨어났습니다.';
  if(r.winner==='crew')return '보물 상자 '+r.goal+'장을 모두 찾았습니다.';
  return '마지막 라운드까지 보물 상자가 남았습니다.';
}
export function resultMoment(r){
  const won=r.role===r.winner;
  return {art:won?'victory':(r.log.at(-1)?.kind==='noise'?'attack':r.winner),title:names[r.winner]+' 승리',caption:(won?'내 팀이 이겼어요! ':'내 팀이 패배했어요. ')+endText(r),effect:won?'reward':'defeat',duration:2450};
}
let introKey='',flipTimer;
export function roundIntro(r,el,manual=false){
  const dialog=document.getElementById('kraken-intro');
  if(!r||r.game!=='kraken'||r.phase!=='play'){
    if(dialog.open)dialog.close();
    clearTimeout(flipTimer);introKey='';return;
  }
  const key='kraken-intro:'+r.code+':'+(r.matchId??'legacy')+':'+r.me+':'+r.round;
  if(!manual&&(key===introKey||sessionStorage.getItem(key)))return;
  if(dialog.open)dialog.close();
  clearTimeout(flipTimer);introKey=key;sessionStorage.setItem(key,'1');
  dialog.classList.remove('turn-over');
  const title=el('h2',r.round+'라운드 · 내 카드');title.id='kraken-intro-title';
  const intro=el('div',undefined,'intro-body');
  intro.append(title,roleCard(el,r));
  if(r.krakenEdition===2)intro.append(el('p',mafiaLine(r),'mafia-count'));
  const hand=manual?r.hand:[...r.hand,...r.players[r.me].cards.filter(Boolean)];
  const fan=el('div',undefined,'intro-fan');
  for(const kind of kinds)for(const value of hand.filter(x=>x===kind)){
    const face=el('div',undefined,'preview-card');face.append(picture(value),el('span',names[value]));fan.append(face);
  }
  intro.append(el('h3',(manual?'남은 미공개 카드':'이번 라운드 시작 손패')+' · '+hand.length+'장'),fan,el('p','카드 종류만 확인하세요. 테이블에 놓인 순서는 비밀입니다.','intro-hint'));
  const close=el('button','카드 뒤집고 테이블로');close.type='button';
  close.onclick=()=>{
    if(dialog.classList.contains('turn-over'))return;
    dialog.classList.add('turn-over');
    flipTimer=setTimeout(()=>{if(dialog.open)dialog.close();},matchMedia('(prefers-reduced-motion: reduce)').matches?0:420);
  };
  intro.append(close);dialog.replaceChildren(intro);dialog.showModal();close.focus({preventScroll:true});
}
export function drawKraken(r,tableSeats,{el,button,act}){
  const table=el('section',undefined,'ocean-table');
  table.setAttribute('aria-label','노터치 크라켄 게임 테이블');
  const total=r.krakenEdition===2?4:3;
  const header=el('header',undefined,'table-score');
  const heading=el('div');heading.append(el('small','전체 보물 상자'),el('h2',r.signal+' / '+r.goal+'장'));
  const progress=el('div',undefined,'treasure-track');progress.setAttribute('aria-hidden','true');
  for(let i=0;i<r.goal;i++)progress.append(el('i',undefined,i<r.signal?'found':''));
  heading.append(progress);
  const round=el('div');round.append(el('small','라운드'),el('strong',r.round+' / '+total));
  header.append(heading,round);table.append(header);
  const log=r.log.filter(e=>e.round===r.round);
  const center=el('div',undefined,'felt-center');
  const title=el('div',undefined,'felt-title');title.append(el('h3','이번 라운드 공개'),el('strong',log.length+' / '+r.players.length+'장'));
  center.append(title,tiles(el,log.map(e=>e.kind),'public-counts'));
  if(log.length){
    const last=log.at(-1);
    center.append(el('p','최근 공개 · '+last.who+' → '+last.target+'의 '+last.slot+'번 '+names[last.kind],'last-draw'));
  }
  table.append(center);
  if(!r.spectating&&r.phase==='intermission')table.append(button('다음 라운드',()=>act('advance'),'advance-round'));
  if(r.spectating){if(r.phase==='end')table.append(el('h2',names[r.winner]+' 승리'));table.append(tableSeats);return table;}
  if(r.phase==='end'){
    const won=r.role===r.winner;
    const result=el('div',undefined,'end-result '+(won?'won':'lost'));
    const copy=el('div');
    copy.append(el('small',won?'내 팀 승리':'내 팀 패배'),el('h2',names[r.winner]+' 승리'),el('p',endText(r)));
    if(r.me===0)copy.append(button(r.practice?'다시 연습하기':'대기실로',()=>act('reset'),'quiet'));
    result.append(picture(won?'victory':(r.log.at(-1)?.kind==='noise'?'attack':r.winner)),copy);table.append(result);
  }
  const opponents=el('div',undefined,'opponent-seats');
  const all=Array.from(tableSeats.children);
  for(let offset=1;offset<all.length;offset++)opponents.append(all[(r.me+offset)%all.length]);
  table.append(el('h3','플레이어 카드','edge-title'),opponents);
  const own=el('div',undefined,'own-rail');own.append(all[r.me]);
  const privateArea=el('div',undefined,'private-area');privateArea.append(roleCard(el,r));
  if(r.krakenEdition===2)privateArea.append(el('p',mafiaLine(r),'mafia-count'));
  const hand=el('div',undefined,'hand-heading');hand.append(el('h3','내 미공개 카드'));
  if(r.phase==='play')hand.append(button('손패 다시 보기',()=>roundIntro(r,el,true),'quiet'));
  privateArea.append(hand,tiles(el,r.hand,'private-counts'));
  own.append(privateArea);table.append(own);
  return table;
}
