let pending={};
export function waitingRoom(room,games,actions,{el,button,act}){
  const game=games[room.game],limit=game.max??({splendor:4,auction:6,dice:5}[room.game]??8);
  const count=room.players.length,ready=room.players.filter(p=>p.ready).length,watches=room.spectators??[];
  const host=room.me===0,box=el('section',undefined,'waiting-room');
  const hero=el('header',undefined,'waiting-hero');
  const title=el('div');title.append(el('small','대기방 · '+room.code),el('h1',game.name),el('p',game.intro));
  hero.append(title);actions.classList.add('waiting-actions');hero.append(actions);box.append(hero);
  if(host){
    const form=el('div',undefined,'waiting-switch'),label=el('label','이번에 할 게임');
    const select=el('select');select.id='lobby-game';label.htmlFor=select.id;
    Object.entries(games).forEach(([id,g])=>{if(g.retired&&id!==room.game)return;const opt=el('option',g.name);opt.value=id;select.append(opt);});
    const key=room.code+'/'+room.game;
    if(key!==pending.key)pending={key,game:room.game};
    select.value=pending.game;
    const apply=button('게임 변경',()=>act('changeGame',{game:select.value}));
    apply.disabled ||= select.value===room.game;select.onchange=()=>{pending.game=select.value;apply.disabled=select.value===room.game;};
    form.append(label,select,apply);box.append(form);
  }
  const table=el('section',undefined,'waiting-felt'),head=el('header');
  head.append(el('h2','플레이어 좌석'),el('span',count+' / '+limit+'명'));table.append(head);
  const seats=el('div',undefined,'waiting-seats');
  room.players.forEach((pl,i)=>{
    const own=room.me===i,seat=el('article',undefined,'waiting-seat'+(own?' own':'')+(pl.ready?' ready':''));
    const avatar=el('span',Array.from(pl.name)[0],'waiting-avatar');avatar.setAttribute('aria-hidden','true');
    const who=el('div');who.append(el('small',[i===0?'방장':'참가자',own?'내 자리':''].filter(Boolean).join(' · ')),el('strong',pl.name));
    const state=el('span',pl.ready?'준비 완료':'준비 대기','waiting-status');
    seat.append(avatar,who,state);
    if(own)seat.append(button(pl.ready?'준비 취소':'준비',()=>act('ready',{ready:!pl.ready,game:room.game}),'seat-ready'));
    seats.append(seat);
  });
  if(count<game.min){const empty=el('div',undefined,'waiting-empty');empty.append(el('span','＋'),el('small',(game.min-count)+'명 더 필요해요'));seats.append(empty);}
  table.append(seats);box.append(table);
  if(watches.length){
    const bench=el('aside',undefined,'watch-bench');bench.append(el('h3','관전석 · '+watches.length+'명'));
    watches.forEach(w=>bench.append(el('span',w+(w===room.viewerName?' (나)':''))));bench.append(el('small','자리가 나면 입장 순서대로 참가해요.'));box.append(bench);
  }
  if(room.notice)box.append(el('p',room.notice,'waiting-notice'));
  const foot=el('footer',undefined,'start-dock'),status=el('div');status.append(el('strong','준비 완료 '+ready+' / '+count+'명'),
    el('small',count<game.min?'최소 '+game.min+'명이 모이면 시작해요.':ready<count?'각자 자기 좌석에서 준비를 눌러 주세요.':host?'모두 준비됐어요. 시작할 수 있어요.':'방장이 시작할 차례예요.'));
  foot.append(status);
  if(host){const start=button('게임 시작',()=>act('start'),'start-control');start.disabled ||= ready!==count||count<game.min;foot.append(start);}
  const practice = el('nav', undefined, 'waiting-practice');
  practice.setAttribute('aria-label', '게임별 연습방');
  practice.append(el('h2', '게임별 연습방'));
  const links = el('div');
  for (const [id, entry] of Object.entries(games)) {
    if(entry.retired)continue;
    const link = el('a', entry.name);
    link.href = '/?demo=' + encodeURIComponent(id);
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', entry.name + ' 연습방 (새 탭)');
    links.append(link);
  }
  practice.append(links);
  box.append(foot, practice);
  return box;
}
