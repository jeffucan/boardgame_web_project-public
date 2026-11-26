import {piece} from './club-art.js';

const inks=['#c55341','#3c78ac','#b17e22','#6b894f','#905891','#468b88','#af683f','#8069b0','#936575','#50738b'];
const bids=['레이즈','덫','속임수'];
let selection={};

function place(node,degrees,radius=39){
  const angle=degrees*Math.PI/180;
  node.style.left=(50+radius*Math.sin(angle))+'%';
  node.style.top=(50-radius*Math.cos(angle))+'%';
}
function pawn(el,i){
  const token=el('i',undefined,'wood-pawn');
  token.style.setProperty('--ink',inks[i]);token.setAttribute('aria-hidden','true');return token;
}
function amount(v){return v>=10000?v/10000+'만':v>=1000?v/1000+'천':String(v);}
function history(room,el,button,act,parent){
  const p=room.panel;
  if(p.journal?.length){
    const details=el('details',undefined,'session-journal');details.append(el('summary','정산 기록'));
    const list=el('ol');p.journal.slice().reverse().forEach(line=>list.append(el('li',line)));details.append(list);parent.append(details);
  }
  if(room.phase==='end'&&room.me===0)parent.append(button(room.practice?'다시 연습하기':'대기실로',()=>act('reset')));
}

export function drawRing(room,brief,board,{el,button,act}){
  const p=room.panel,r=p.ring,me=room.me,n=r.pots.length;
  const live=room.phase==='play',mine=live&&room.turn===me;
  const laying=r.stage==='행동 카드 놓기',moving=r.stage==='게임 말 이동';
  const key=[room.code,room.matchId,me,room.round].join('/');
  if(selection.key!==key)selection={key,focus:r.positions[me]??0};
  if(!p.hand.includes(selection.card))selection.card=null;
  const allowed=new Map(p.options.map(o=>[o.key,o.label]));
  const settling=moving&&room.turn===r.order.at(-1);
  const next=live&&!settling?r.order[(r.order.indexOf(room.turn)+1)%r.order.length]:null;
  const named=i=>room.players[i].name+(i===me&&room.players[i].name!=='나'?' (나)':'');
  const rows=el('section',undefined,'running-order');
  rows.append(el('h3','차례 순서'));
  const order=el('ol');r.order.forEach((i,idx)=>{
    const seat=el('li');seat.classList.toggle('on-turn',live&&room.turn===i);
    const mark=el('span',String(idx+1),'order-index');
    const info=el('span');info.append(el('b',named(i)),el('small',(live&&room.turn===i?'현재 차례 · ':next===i?'다음 · ':'')+amount(r.scores[i])));
    seat.append(mark,pawn(el,i),info);order.append(seat);
  });
  rows.append(order);brief.append(rows);

  const felt=el('div',undefined,'casino-wheel');
  felt.setAttribute('role','group');felt.setAttribute('aria-label','시계 방향 테이블 '+n+'개');
  const hub=el('div',undefined,'wheel-hub');
  const art=el('img');art.src='/vabanque.webp';art.alt='';
  const phase=el('h2',live?r.stage:p.title);
  const turn=el('b',live?(mine?'내 차례':room.players[room.turn].name+' 차례'):'게임 종료');
  turn.setAttribute('role','status');
  hub.append(art,el('small','ROUND '+room.round+' / 4'),phase,turn);felt.append(hub);
  const help=el('p',undefined,'wheel-help'),detail=el('div',undefined,'stop-detail');
  detail.setAttribute('aria-live','polite');
  const hand=el('section',undefined,'bid-hand');hand.append(el('h3','내 행동 카드'));
  const fan=el('div',undefined,'bid-fan'),controls=[];
  const update=()=>{
    help.textContent=!live?p.title:!mine?room.players[room.turn].name+' 님이 '+r.stage+' 진행 중':moving?'내 말에서 시계 방향으로 최대 4칸. 도착할 테이블을 누르세요.':laying?selection.card?selection.card+' 카드를 놓을 테이블을 누르세요.':'아래 손패에서 놓을 카드를 먼저 고르세요.':amount(r.stake)+' 칩을 놓을 테이블을 누르세요.';
    controls.forEach(({node,k,d})=>{
      const action=moving?String(d):laying?selection.card?k+'-'+bids.indexOf(selection.card):null:String(k);
      node.dataset.action=action!==null&&allowed.has(action)?action:'';
      node.classList.toggle('legal',!!node.dataset.action);
      node.classList.toggle('reachable',moving&&!!node.dataset.action);
      node.setAttribute('aria-label',(node.dataset.action?allowed.get(action):'테이블 '+(k+1))+' · 판돈 '+r.pots[k].toLocaleString());
    });
    fan.querySelectorAll('button').forEach((card,j)=>card.setAttribute('aria-pressed',String(selection.card===bids[j])));
  };
  function inspect(k){
    selection.focus=k;
    const people=r.order.filter(i=>r.positions[i]===k).map(named);
    const cards=r.laid[k].map(c=>room.players[c.owner].name+'의 '+(c.kind||'뒷면 카드'));
    detail.replaceChildren(el('strong','테이블 '+(k+1)),el('span','판돈 '+r.pots[k].toLocaleString()+' · '+(people.join(', ')||'말 없음')),el('small',cards.join(' / ')||'놓인 카드 없음'));
  }
  r.pots.forEach((pot,k)=>{
    const angle=360*k/n,d=(k-r.positions[me]+n)%n;
    const arrow=el('span','➜','track-arrow');arrow.setAttribute('aria-hidden','true');place(arrow,angle+180/n,40);
    arrow.style.setProperty('--a',(angle+180/n)+'deg');felt.append(arrow);
    const node=button('',()=>{
      inspect(k);
      if(node.dataset.action)act('choose',{choice:node.dataset.action,matchId:room.matchId,ballot:room.ballot});
    },'wheel-stop');
    node.dataset.table=k+1;place(node,angle,39.5);
    const stack=el('span',undefined,'table-stake');stack.append(el('i'),el('span',amount(pot)));
    node.append(el('strong',String(k+1)),stack);
    const occupants=r.order.filter(i=>r.positions[i]===k);
    const cluster=el('span',undefined,'pawn-cluster');
    occupants.forEach(i=>cluster.append(pawn(el,i)));node.append(cluster);
    if(occupants.includes(me))node.append(el('small','나','self-pin'));
    if(r.laid[k].length)node.append(el('span','▧'+r.laid[k].length,'laid-count'));
    if(mine&&moving&&allowed.has(String(d)))node.append(el('span',d?'+'+d:'유지','step-pin'));
    node.addEventListener('focus',()=>inspect(k));node.addEventListener('mouseenter',()=>inspect(k));
    felt.append(node);controls.push({node,k,d});
  });
  bids.forEach((name,j)=>{
    const card=button('',()=>{selection.card=name;update();},'bid-card');
    card.disabled ||= !mine||!laying||!p.hand.includes(name);
    card.classList.toggle('spent',!p.hand.includes(name));
    card.setAttribute('aria-label',name+' 카드 선택');
    card.append(piece('bid',j),el('strong',name),el('small',!p.hand.includes(name)?'사용함':['판돈 올리기','상대 몫 가로채기','빈 작전'][j]));
    fan.append(card);
  });
  hand.append(fan);update();inspect(selection.focus);
  const stage=el('div',undefined,'wheel-stage');
  stage.append(felt);board.append(stage,help,detail);if(!room.spectating)board.append(hand);
  history(room,el,button,act,board);
}

// Seat everyone relative to the viewer, with the viewer at six o’clock.
function seated(room,el,center,caption,order=room.players.map((_,i)=>i),pick=null){
  const scene=el('div',undefined,'council-felt');
  scene.append(center);center.classList.add('council-center');
  const own=order.indexOf(room.me);
  order.forEach((i,j)=>{
    const label=pick?.querySelector('input[value="'+i+'"]')?.parentElement;
    const tag=label||el('div');tag.classList.add('council-seat');
    if(!label)tag.append(el('strong',room.players[i].name));tag.prepend(pawn(el,i));
    const sub=caption(i);if(sub)tag.append(el('small',sub));
    if(room.turn===i&&room.phase==='play')tag.classList.add('active-chair');
    if(room.me===i)tag.classList.add('own-chair');
    place(tag,180+(j-own)*360/order.length,38);scene.append(tag);
  });
  return scene;
}
export function arrangeSurface(room,surface,brief,board,el){
  const g=room.game;
  if(g==='auction'&&room.panel?.ring){
    surface.classList.add('wheel-table');surface.dataset.seated='yes';return;
  }
  surface.classList.add('physical-table');
  if(['othello','quoridor','connect4','saboteur'].includes(g)){surface.prepend(board);surface.dataset.seated='yes';return;}
  if(g==='splendor'){
    const market=el('div',undefined,'market-rows');
    const rows=[0,1,2].map((i)=>{
      const row=el('section',undefined,'market-tier');row.append(el('h3',(i+1)+'단계'));return row;
    });
    const reserve=el('section',undefined,'market-tier personal-reserve');reserve.append(el('h3','내 예약 카드'));
    for(const card of [...board.children]){
      const tier=card.dataset.tier;
      if(tier==='nobles')market.append(card);
      else (tier==='hand'?reserve:rows[Number(tier)]).append(card);
    }
    market.append(...rows.reverse());if(reserve.children.length>1)market.append(reserve);
    board.replaceChildren(market);surface.prepend(board);return;
  }
  if(g==='dice'){
    const pad=el('section',undefined,'dice-pit');
    const tray=brief.querySelector('.dice-tray');
    if(tray){
      pad.append(brief.querySelector('h2'),tray);
      const roll=brief.querySelector('button');if(roll&&room.panel.options.some(o=>o.key==='roll'))pad.append(roll);
      surface.prepend(pad);
    }
    const earnings=brief.querySelector('.casino-earnings');
    if(tray)pad.after(board);else surface.prepend(board);
    if(earnings)surface.prepend(earnings);
    if(!brief.childElementCount)brief.hidden=true;return;
  }
  const center=el('div'),p=room.panel,t=room.table;
  let scene;
  if(g==='dalmuti'){
    center.append(brief.querySelector('.trick-pile'));
    scene=seated(room,el,center,i=>(t.passed.includes(i)?'패스 · ':'')+t.sizes[i]+'장',t.seats);
    board.replaceChildren(scene);
  }else if(g==='werewolf'){
    center.append(...board.children);
    scene=seated(room,el,center,i=>i===room.me?'나':'',undefined);
    board.replaceChildren(scene);
  }else if(g==='coup'&&p.influence){
    const art=el('img');art.src='/coup.webp';art.alt='';
    center.append(art,el('strong','궁정'),el('small',p.title));
    scene=seated(room,el,center,i=>p.influence[i].coins+'코인 · '+p.influence[i].count+'장');
    scene.querySelectorAll('.council-seat').forEach((seat,i)=>{
      const row=el('div',undefined,'influence-backs');for(let k=0;k<p.influence[i].count;k++)row.append(el('i'));
      seat.prepend(row);if(p.influence[i].lost.length)seat.append(el('small',p.influence[i].lost.join(' · ')));
    });
    board.replaceChildren(scene);
  }else if(g==='avalon'&&p.quest){
    const pick=brief.querySelector('.team-pick'),q=p.quest;
    const art=el('img');art.src='/avalon.webp';art.alt='';
    center.append(art,el('strong',room.round+'차 원정'),el('small',pick?p.pick.count+'명 선택':p.title));
    const seats=seated(room,el,center,i=>q.leader===i?'원정대장':q.team?.includes(i)?'원정대원':i===room.me?'나':'',undefined,pick);
    if(pick){
      const submit=pick.querySelector('button');center.append(submit);pick.append(seats);scene=pick;
    }else scene=seats;
    board.prepend(scene);if(!board.parentElement)surface.append(board);
  }else return;
  board.classList.add('club-zones');surface.prepend(board);surface.dataset.seated='yes';
}

