import {waitingRoom} from './waiting-room.js';
import {drawKraken,roundIntro,resultMoment} from './kraken-table.js';
import {drawPanel} from './panel.js';
import {arrangeSurface} from './playing-surfaces.js';
import { drawStrategy } from './strategy.js';
const $ = id => document.getElementById(id);
const labels = { signal: '보물 상자', noise: '크라켄', empty: '빈 상자', crew: '시민팀', shadow: '마피아팀' };
import {additions,addLibraryCards} from './developing.js';
addLibraryCards(el);
const games = {...additions,
  quoridor:{difficulty:'보통',minutes:20,name:'쿼리도',min:2,max:4,intro:'말을 옮길까요, 울타리를 놓을까요? 맞은편에 먼저 도착하세요.'},
  saboteur:{difficulty:'보통',minutes:30,name:'사보타지',min:3,max:10,intro:'누가 통로를 막고 있을까요? 도구를 지키고 금광의 위치를 추리하세요.'},
  connect4:{difficulty:'쉬움',minutes:10,name:'커넥트 포',min:2,max:2,intro:'일곱 열 중 하나에 말을 떨어뜨려 네 개를 먼저 이으세요.'},
  othello:{difficulty:'보통',minutes:20,name:'오델로',min:2,max:2,intro:'흑돌과 백돌로 서로의 돌을 뒤집으세요. 마지막에 더 많은 돌이 내 색이면 이겨요.'},
  avalon:{difficulty:'어려움',minutes:40,name:'레지스탕스 아발론',min:5,max:10,intro:'누구와 원정을 떠날까요? 원정대에 찬반을 던지고 멀린의 정체를 지키세요.'},
  coup:{difficulty:'보통',minutes:15,name:'레지스탕스 쿠',min:2,max:6,intro:'내게 없는 역할도 주장할 수 있어요. 상대의 말을 믿거나 도전해서 마지막 영향력을 지키세요.'},
  werewolf: {difficulty:'보통',minutes:10,max:8, name: '한밤의 늑대인간', min: 3, intro: '한 번의 밤이 지나면 내 역할도 바뀔 수 있어요. 친구들의 말을 맞춰 보고 늑대를 지목하세요.', strategy: true },
  dalmuti: {difficulty:'쉬움',minutes:15,max:8, name: '달무티', min: 4, intro: '같은 숫자를 몇 장씩 묶어 낼까요? 높은 패를 아껴 쓰면서 가장 먼저 손을 비우세요.', strategy: true },
  splendor: {difficulty:'보통',minutes:30,max:4, name: '스플렌더', min: 2, intro: '보석을 모아 개발 카드를 사고, 영구 할인을 쌓아 먼저 15점에 도전하세요.', strategy: true },
  kraken: {difficulty:'쉬움',minutes:15,max:8, intro: '누구의 말을 믿고 상자를 열까요? 보물을 찾으려는 시민팀과 크라켄을 노리는 마피아팀의 심리전입니다.', name: '노터치 크라켄', min: 4 },
  auction: {difficulty:'보통',minutes:30,max:6, intro: '칩을 쌓고 덫을 숨기세요. 네 라운드 동안 카지노 테이블에서 가장 많은 판돈을 챙기면 이깁니다.', name: '바방크', min: 3 },
  dice: {difficulty:'쉬움',minutes:25,max:5, intro: '주사위를 굴려 여섯 카지노의 지폐를 노리세요. 중립 주사위도 순위와 동률 판정에 참여합니다.', name: '라스베가스', min: 2 },
};
const selectedGame = () => document.querySelector('[name=game]:checked').value;
let bidDraft = '';
const storageKey = 'midnight-relay-sessions';
let invite = (new URL(location.href).searchParams.get('room') || '').toUpperCase();
let sessions = {};
try { sessions = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
let session = sessions[invite || sessionStorage.getItem('relay-room')];
let room;
let screen = '';
let freshReveal;
let previousChat = '';
let displayedRecap;
let motionBefore;
let introOpen=false;
let introScroll=0;
let dieAnimation;
let momentTimer;
let revealQueue = [];
let chatSending = false;
let pendingChat;
try {
  const tab = JSON.parse(sessionStorage.getItem('relay-seat'));
  if (tab && (!invite || invite === tab.code)) session=tab;
} catch {}
const demoGame=new URL(location.href).searchParams.get('demo');
let practice=null;
if(demoGame&&Object.hasOwn(games,demoGame)&&!games[demoGame].retired){
  practice=demoGame==='kraken'?(await import('./practice.js')).practiceSession()
    :(await import('./club-practice.js')).practiceSession(demoGame);
}
if(demoGame&&games[demoGame]?.retired)history.replaceState(null,'','/');
if(practice)session={code:'연습방'};
let busy = false;
let polling = false;
let connectionError = false;
$('code').value = invite;

function el(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function status(message = '') {
  $('status').hidden = !message;
  $('status').textContent = message;
}

function button(text, click, className) {
  const item = el('button', text, className);
  item.disabled = busy;
  item.addEventListener('click', click);
  return item;
}

const pipPositions = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

function dieFace(value) {
  const die = el('span', undefined, 'die-face');
  die.setAttribute('role', 'img');
  die.setAttribute('aria-label', value + ' 눈');
  for (const position of pipPositions[value - 1]) {
    const pip = el('i');
    pip.style.gridArea = (Math.floor(position / 3) + 1) + ' / ' + (position % 3 + 1);
    die.append(pip);
  }
  return die;
}

function metrics(items) {
  const row = el('div', undefined, 'metrics');
  for (const item of items) row.append(el('span', item));
  return row;
}

function otherGame(brief, board) {
  const auction = room.game === 'auction';
  const names = room.players.map(player => player.name);
  const done = room.phase === 'end';
  const play = room.phase === 'play';
  const mine = room.turn === room.me;
  const count = auction ? 5 : 2;
  const heading = done ? room.winners.map(index => names[index]).join(', ') + ' 승리'
    : !play ? room.round + '라운드 종료'
    : auction ? '비밀 입찰' : mine ? '내 차례' : names[room.turn] + ' 님 차례';
  brief.append(el('h2', heading));
  const round = '라운드 ' + room.round + '/' + count;
  if (auction) {
    brief.append(metrics([round, '물건 가치 ' + room.lots[room.round - 1] + '점', '내 잔액 ' + room.cash[room.me] + '코인']));
    if (play && !room.submitted[room.me]) {
      const form = el('form', undefined, 'turn-actions');
      const label = el('label', '입찰액 (0은 통과)');
      const input = el('input');
      Object.assign(input, { type: 'number', min: 0, max: room.cash[room.me], step: 1, required: true });
      input.id = 'bid-amount';
      input.inputMode = 'numeric';
      input.value = bidDraft;
      input.addEventListener('input', () => { bidDraft = input.value; });
      label.append(input);
      const submit = el('button', '입찰 확정');
      submit.disabled = busy;
      form.append(label, submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        void act('bid', { amount: input.valueAsNumber, round: room.round });
      });
      brief.append(form);
    } else if (play) {
      brief.append(el('p', '내 입찰 ' + room.ownBid + '코인 · 다른 참가자를 기다리는 중'));
    }
  } else {
    brief.append(metrics(play ? [round, '내 남은 주사위 ' + room.left[room.me] + '개'] : [round]));
    if (play && room.roll) {
      const roll = el('div', undefined, 'roll-list');
      roll.append(el('strong', '굴린 눈'), ...room.roll.map(dieFace));
      brief.append(roll);
    }
    if (play && mine && !room.roll) brief.append(button('주사위 굴리기', () => act('roll')));
    if (play && mine && room.roll) brief.append(el('p', '배치할 숫자의 구역을 고르세요.'));
  }
  if (!done && !play) brief.append(button('다음 라운드', () => act('advance')));
  if (done && room.me === 0) brief.append(button('대기실로', () => act('reset')));

  if (!auction) {
    room.board.forEach((zone, i) => {
      const seat = el('article', undefined, 'seat zone');
      seat.append(el('h3', (i + 1) + '번 구역'), el('p', room.prizes[i] + '점', 'zone-prize'));
      const occupants = el('ul', undefined, 'zone-list');
      zone.forEach((amount, j) => {
        if (amount) occupants.append(el('li', names[j] + ' · ' + amount + '개'));
      });
      if (occupants.children.length) seat.append(occupants);
      else seat.append(el('p', '아직 배치 없음', 'zone-empty'));
      if (play && mine && room.roll?.includes(i + 1)) {
        seat.append(button((i + 1) + ' 배치', () => act('place', { face: i + 1 })));
      }
      board.append(seat);
    });
  }
}

function otherLog() {
  const log = el('section', undefined, 'panel log');
  const entries = el('ol');
  const names = room.players.map(player => player.name);
  for (const event of [...room.log].reverse()) {
    const result = room.game === 'auction'
      ? (event.winner === null ? '유찰' : names[event.winner] + ' 낙찰 · ' + event.paid + '코인')
        + ' · 입찰 ' + event.bids.map((bid, i) => names[i] + ' ' + bid).join(', ')
      : event.awards.filter(award => award.winner !== null)
        .map(award => award.face + '번 ' + names[award.winner] + ' +' + award.prize).join(' · ') || '득점 없음';
    entries.append(el('li', event.round + 'R · ' + result));
  }
  log.append(el('h2', '라운드 결과'), entries);
  return log;
}

function render() {
  const eventHistoryOpen=$('room').querySelector('.event-history[open]')!==null;
  const game = room?.game ?? selectedGame();
  const choices = new Map([...$('room').querySelectorAll('select[data-choice]')].map(input => [input.dataset.choice,input.value]));
  const focusBid = document.activeElement?.id === 'bid-amount';
  const notice = $('status');
  if (room && notice.parentElement === $('room-entry')) document.querySelector('.mast').after(notice);
  if (!room && notice.parentElement !== $('room-entry')) $('room-entry').prepend(notice);
  $('entry-title').textContent = games[game].name;
  $('game-intro').textContent = games[game].intro;
  $('difficulty-value').textContent = games[game].difficulty;
  $('duration-value').textContent = '약 ' + games[game].minutes + '분';
  $('rules-game').textContent = games[game].name;
  $('practice-link').href='/?demo='+game;
  $('empty-practice').href=$('practice-link').href;
  $('practice-link').setAttribute('aria-label',games[game].name+' 혼자 연습하기');
  $('join-link').hidden = Boolean(room);
  $('room').dataset.game = game;
  for (const rule of document.querySelectorAll('[data-rules]')) rule.hidden = rule.dataset.rules !== game;
  $('landing').hidden = Boolean(room);
  $('room-layout').hidden = !room;
  updateScreen(game);
  roundIntro(room?.spectating?null:room,el);
  renderChat();
  for (const control of $('entry').querySelectorAll('button')) control.disabled = busy;
  if (!room) return;
  const toolbar = el('div', undefined, 'toolbar');
  const title = el('h1', '방 ');
  title.append(el('strong', room.code));
  const actions = el('div');
  actions.append(button('초대 링크 복사', async () => {
    const url = new URL('/', location.href);
    url.searchParams.set('room', room.code);
    try {
      await navigator.clipboard.writeText(url.href);
      status('초대 링크를 복사했습니다.');
    } catch {
      window.prompt('아래 초대 링크를 복사해 주세요.',url.href);
    }
  }, 'quiet'), button('나가기', leaveRoom, 'quiet'));
  if(room.practice)actions.firstElementChild.remove();
  actions.prepend(button('채팅', () => {
    $('chat-panel').scrollIntoView({block:'center'});
    $('chat-text').focus({preventScroll:true});
  }, 'quiet'));
  if (room.phase === 'lobby') toolbar.append(el('span', games[game].name, 'game-title'), title, actions);
  else toolbar.append(el('span',room.spectating?'관전석 · '+room.code:room.practice?'1인 연습 · 자동 플레이어 '+(room.players.length-1)+'명':'게임 테이블  /  '+room.code,'game-title'),el('h1',games[game].name),actions);
  if(game!=='kraken'&&!games[game].mark){
    toolbar.classList.add('edition-header');
    const image=el('img',undefined,'edition-art');
    image.src='/'+(game==='auction'?'vabanque':game)+'.webp';image.alt='';
    toolbar.prepend(image);
  }
  const brief = el('div', undefined, 'brief');
  const host = room.me === 0;
  const board = el('div', undefined, 'seats');
  if (room.phase === 'lobby') {
    $('room').replaceChildren(waitingRoom(room,games,actions,{el,button,act}));return;
  } else if (room.classic) {
    drawPanel(room,brief,board,{el,button,act,dieFace});
  } else if (games[game].strategy) {
    drawStrategy(room,brief,board,{el,button,act});
  } else if (game !== 'kraken') {
    otherGame(brief, board);
  }
  const seats = el('div', undefined, 'seats');
  room.players.forEach((player, target) => {
    const active = room.phase === 'play' && room.turn === target;
    const own = target === room.me;
    const seat = el('article', undefined, active ? 'seat active' : 'seat');
    const head = el('header');
    const avatar = el('span', [...player.name][0], 'seat-avatar');
    avatar.setAttribute('aria-hidden', 'true');
    head.append(avatar, el('h3', player.name));
    const tags = [own && '나', player.host && '방장', active && '현재 차례', labels[player.role]].filter(Boolean);
    if (room.phase==='lobby') tags.push(player.ready?'준비 완료':'준비 중');
    if (room.scores) tags.push(room.scores[target] + '점');
    if (!room.spectating && !room.classic && game === 'auction' && room.phase === 'play') tags.push(room.submitted[target] ? '입찰 완료' : '입찰 대기');
    if (tags.length) head.append(el('small', tags.join(' · ')));
    seat.append(head);
    if (player.cards) {
      const cards = el('div', undefined, 'cards');
      player.cards.forEach((kind, slot) => {
        const pickable = !own && !kind && room.phase === 'play' && room.turn === room.me;
        const label = (slot + 1) + '번';
        const card = pickable ? button(label, () => act('reveal', { target, slot }), 'card closed')
          : el('span', kind ? labels[kind] : label, 'card ' + (kind || 'closed'));
        if (kind) {
          const image=el('img'); image.src='/card-'+kind+'.webp'; image.alt='';
          card.replaceChildren(image,el('span',labels[kind]));
        }
        if (pickable) card.setAttribute('aria-label', player.name + ' 님의 ' + label + ' 카드 공개');
        if(kind&&freshReveal?.target===player.name&&freshReveal.slot===slot+1)card.classList.add('just-turned');
        cards.append(card);
      });
      seat.append(cards);
    }
    seats.append(seat);
  });
  freshReveal=undefined;
  const sections=[toolbar];
  if(room.events?.length){
    const history=el('details',undefined,'event-history');
    history.open=eventHistoryOpen;
    const latest=room.events.at(-1);
    history.append(el('summary','공개 기록 · '+latest.title));
    const list=el('ol');
    for(const e of room.events.slice().reverse()){
      const item=el('li');item.append(el('b',e.title),el('span',e.caption));
      for(const line of e.lines)item.append(el('small',line));
      list.append(item);
    }
    history.append(list);sections.push(history);
  }
  if (room.phase!=='lobby') sections.push(turnBanner());
  const recap=roomRecap();
  if(recap)sections.push(recap);
  if(game==='kraken'&&room.phase!=='lobby')sections.push(drawKraken(room,seats,{el,button,act}));
  else if(room.phase!=='lobby'&&(room.classic||games[game].strategy)){
    const surface=el('section',undefined,'club-table');
    surface.append(brief);
    if(board.children.length){
      board.classList.add('zones','club-zones');
      surface.append(board);
    }
    seats.classList.add('table-players');
    if(!room.spectating||game==='dice'||room.panel?.ring||room.panel?.race||room.panel?.mine||room.panel?.four||room.panel?.discs)arrangeSurface(room,surface,brief,board,el);
    sections.push(surface);
    if(!surface.dataset.seated)sections.push(seats);
  }else sections.push(brief,seats);
  $('room').replaceChildren(...sections);
  if(motionBefore){animateTableChange(motionBefore,room);motionBefore=null;}
  if(recap){
    const id=recap.dataset.event;
    if(id!==displayedRecap&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const gamesWithDice=['dice','yacht'];
      const start=gamesWithDice.includes(room.game)?'translateY(5px) rotate(-1deg)':'translateY(5px)';
      recap.animate([{opacity:.55,transform:start},{opacity:1,transform:'translateY(0)'}],{duration:250});
      const pieces=$('room').querySelectorAll('.game-recap-winner,.lamp.lit,.drop-hole.last,.last-stone');
      for(const piece of pieces)if(piece!==recap)piece.animate([{opacity:.64},{opacity:1}],{duration:290});
    }
    displayedRecap=id;
  }
  for (const input of $('room').querySelectorAll('select[data-choice]')) {
    const previous = choices.get(input.dataset.choice);
    if ([...input.options].some(option => option.value === previous)) input.value = previous;
  }
  if (focusBid) $('bid-amount')?.focus({ preventScroll: true });
  if (board.children.length&&!board.parentElement) { board.classList.add('zones'); $('room').append(board); }
  if (room.log?.length && game !== 'kraken') { $('room').append(otherLog()); return; }
  if (room.log?.length) {
    const log = el('details', undefined, 'panel log');
    const entries = el('ol');
    for (const event of [...room.log].reverse()) {
      entries.append(el('li', event.round + 'R · ' + event.who + ' → ' + event.target + ' ' + event.slot + '번 · ' + labels[event.kind]));
    }
    log.append(el('summary', '전체 공개 기록 · '+room.log.length+'장'), entries);
    $('room').append(log);
  }
}

async function request(action, fields = {}, credentials = session) {
  if(practice)return practice.request(action,fields,room?.revision);
  const url = new URL('/api/room', location.href);
  const headers = {};
  if (credentials) headers.Authorization = 'Bearer ' + credentials.token;
  const options = { headers, cache: 'no-store', signal: AbortSignal.timeout(12000) };
  if (action === 'state') {
    url.searchParams.set('code', credentials.code);
    if (room) url.searchParams.set('since', room.revision);
  } else {
    options.method = 'POST';
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify({ action, ...fields });
  }
  const response = await fetch(url, options);
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}

function leaveRoom() {
  if (!room) return;
  if (!room.spectating && !room.practice && room.phase!=='lobby' && room.phase!=='end' && !confirm('지금 나가면 이번 게임이 종료되고 남은 친구들은 대기실로 돌아갑니다. 나갈까요?')) return;
  void act('leave',{fromPhase:room.phase,matchId:room.matchId});
}
function clearSeat() {
  if (session) {
    let saved={};
    try { saved=JSON.parse(localStorage.getItem(storageKey))||{}; } catch {}
    if (saved[session.code]?.token===session.token) delete saved[session.code];
    sessions=saved;localStorage.setItem(storageKey,JSON.stringify(saved));
  }
  sessionStorage.removeItem('relay-room');sessionStorage.removeItem('relay-seat');
  session=room=undefined;pendingChat=undefined;
  $('chat-text').value='';$('code').value='';bidDraft='';
  invite='';document.querySelector('[name=visibility][value=private]').checked=true;history.replaceState(null,'','/');status();void loadRooms();
}
function updateScreen(game) {
  const next=room?(room.phase==='lobby'?'waiting':'playing'):'home';
  document.title=room?games[game].name+' · '+(next==='waiting'?'대기실':'게임 테이블'):'엄크크 동아리';
  if (screen===next) return;
  screen=next;document.body.dataset.screen=next;
  if(room&&!introOpen) document.body.dataset.gate='inside';
  if(room) history.replaceState(null,'',(room.practice?'/?demo='+room.game:'/?room='+room.code)+'#'+next);

  $('rules').hidden = $('rules-link').hidden = next==='home' && $('detail-game').hidden;
  $('rules').open=false;
  window.scrollTo(0,0);
  if(next!=='playing'){clearTimeout(momentTimer);revealQueue=[];$('moment').replaceChildren();}
}
function animateTableChange(previous,current){
  if(!previous||previous.matchId!==current.matchId||previous.code!==current.code||
    current.game==='bang'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const root=$('room');
  const event=current.events?.at(-1),changed=event&&event.id!==previous.events?.at(-1)?.id;
  const hand=root.querySelector('.playable-hand,.mine-hand,.bid-hand,.ceremony-hand,.market-reserve,.private-area');
  const table=root.querySelector('.trick-pile,.mine-stage,.wheel-table,.chip-offer,.council-felt,.hands-on,.physical-table,.table-scene');
  let count=0,towardsHand=false;
  if(changed&&current.game==='dalmuti'&&event.caption.includes('카드'))count=Number(event.caption.match(/(\d+)장/)?.[1]??0);
  if(changed&&current.game==='avalon'&&event.caption.startsWith('성공 카드'))count=current.panel?.quest?.team?.length??1;
  if(changed&&current.game==='coup'&&event.title==='영향력 공개')count=1;
  if(changed&&current.game==='werewolf'&&event.title==='아침이 밝았어요')count=3;
  if(changed&&current.game==='auction'&&event.caption.includes('행동 카드'))count=1;
  if(changed&&current.game==='splendor'&&event.caption.includes('카드')){count=1;towardsHand=true;}
  if(changed&&current.game==='halli'&&event.caption.includes('카드'))count=1;
  if(changed&&current.game==='saboteur'&&event.caption.includes('카드'))count=1;
  if(changed&&current.game==='nothanks'&&event.caption.includes('받기')){count=1;towardsHand=true;}
  if(changed&&current.game==='code777'&&event.caption.includes('질문 카드'))count=1;
  if(changed&&current.game==='davinci'&&event.caption.includes('뽑음')){count=1;towardsHand=true;}
  if(current.game==='kraken'&&current.log?.length>previous.log?.length)count=1;
  if(changed&&current.game==='dice'&&current.panel?.dice?.roll&&!previous.panel?.dice?.roll){
    root.querySelectorAll('.rolled-dice .die-face').forEach((die,i)=>die.animate([
      {transform:'translate(-10px,-13px) rotate(-90deg)',opacity:.4},
      {transform:'translate(0,0) rotate(0)',opacity:1}
    ],{duration:400,delay:i*28,easing:'ease-out',fill:'backwards'}));
  }
  if(!table||!count)return;
  const board=table.getBoundingClientRect();
  const edge=hand?.getBoundingClientRect();
  const mid={x:board.left+board.width*.5,y:board.top+Math.min(board.height*.35,150)};
  const outer=edge?{x:edge.left+edge.width*.5,y:edge.top+24}:{x:mid.x+70,y:mid.y+72};
  const [from,to]=towardsHand?[mid,outer]:[outer,mid];
  if(Math.max(from.y,to.y)<0||Math.min(from.y,to.y)>innerHeight)return;
  for(let j=0;j<Math.min(count,8);j++){
    const piece=el('i',undefined,'table-card-flight');
    piece.setAttribute('aria-hidden','true');
    Object.assign(piece.style,{left:from.x+'px',top:from.y+'px'});
    document.body.append(piece);
    piece.animate([{transform:'translate(-50%,-50%) rotate(-18deg)',opacity:.85},
      {transform:'translate('+(to.x-from.x-17+j*3)+'px,'+(to.y-from.y-24)+'px) rotate(8deg)',opacity:.28}],
      {duration:470,delay:j*100,easing:'ease-out',fill:'both'}).finished.then(()=>piece.remove(),()=>piece.remove());
  }
}
function roomRecap(){
  if(room.game==='bang')return;
  const event=room.events?.at(-1);
  const reveal=room.game==='kraken'?room.log?.at(-1):null;
  const end=room.phase==='end'&&(room.winners?.length||room.winner);
  if(!event&&!reveal&&!end)return;
  const line=el('div',undefined,'game-recap'+(end?' game-recap-winner':''));
  line.setAttribute('role','status');
  line.dataset.event=[room.matchId,room.phase,event?.id,reveal?room.log.length:0].join('/');
  if(end){
    const outcome=room.winner?labels[room.winner]+' 승리':
      ['connect4','othello','fifteen'].includes(room.game)&&room.winners.length===2?'무승부':
      room.winners.map(i=>room.players[i].name).join(', ')+' 승리';
    line.append(el('small','게임 결과'),el('strong',outcome));
  }else if(reveal){
    line.append(el('small',reveal.who+' → '+reveal.target),el('strong',labels[reveal.kind]+' 공개'));
  }else{
    line.append(el('small',event.title),el('strong',event.caption));
  }
  return line;
}
function turnBanner(){
  let text;
  if(room.phase==='end') text='게임 종료';
  else if(room.phase==='intermission') text=room.round+'라운드 종료';
  else if(Number.isInteger(room.turn)) text=(room.turn===room.me?'내 차례':room.players[room.turn].name+' 님 차례');
  else if(room.classic) text=room.panel.title;
  else if(room.game==='auction') text=room.submitted[room.me]?'입찰 완료 · 다른 사람을 기다리는 중':'모두의 차례 · 비밀 입찰';
  else text=room.table.submitted?'제출 완료 · 다른 사람을 기다리는 중':room.table.stage==='night'?'모두의 차례 · 밤 행동':'모두의 차례 · 토론과 투표';
  if(room.game==='kraken'&&room.phase==='play'&&room.turn===room.me)text='내 차례 · 다른 사람의 카드 한 장을 여세요';
  const bar=el('div',text,'turn-banner'+(room.turn===room.me?' mine':''));
  if(room.game==='kraken'&&room.role)bar.append(el('span','내 역할 · '+labels[room.role],'banner-role '+room.role));
  bar.setAttribute('role','status');return bar;
}
function showNextMoment(){
  clearTimeout(momentTimer);
  const next=revealQueue.shift();
  const target=$('moment');target.replaceChildren();target.classList.toggle('public-notice',Boolean(next?.game));
  if(!next)return;
  const box=el('div',undefined,'moment-box '+(next.effect||''));
  if(next.kind||next.art){
    const image=el('img');image.src=next.art?'/kraken-'+next.art+'.webp':'/card-'+next.kind+'.webp';image.alt='';
    box.append(image);
  }
  if(next.game){
    const image=games[next.game].mark?el('span',games[next.game].mark,'duel-cover'):el('img');
    if(!games[next.game].mark){image.src='/'+next.game+'.webp';image.alt='';}
    const copy=el('div',undefined,'notice-copy');
    copy.append(el('strong',next.title),el('span',next.caption));
    for(const line of next.lines)copy.append(el('small',line));
    const close=el('button','×');close.type='button';close.setAttribute('aria-label','알림 닫기');close.onclick=showNextMoment;
    box.append(image,copy,close);
  }else box.append(el('strong',next.title),el('small',next.caption));
  target.append(box);
  momentTimer=setTimeout(showNextMoment,next.duration??1150);
}
function accept(next) {
  const old=room;
  if(old && old.code===next.code && old.matchId===next.matchId && next.revision<old.revision)return false;
  freshReveal=next.game==='kraken'&&next.matchId===old?.matchId&&next.log?.length>(old?.log?.length??0)?next.log.at(-1):undefined;
  if(old&&old.gameVersion!==next.gameVersion)motionBefore=old;
  room=next;
  const sameRoom=old?.code===next.code;
  if(!sameRoom||old?.matchId!==next.matchId){
    clearTimeout(momentTimer);revealQueue=[];$('moment').replaceChildren();
  }else if(next.events?.length){
    const fresh=next.events.filter(e=>!e.recap&&e.id>(old.events?.at(-1)?.id??0));
    if(fresh.length){
      const active=$('moment').childElementCount>0;
      revealQueue.push(...fresh.map(e=>({...e,game:next.game,effect:'public-choice',duration:4400})));
      revealQueue=revealQueue.slice(-3);
      if(!active)showNextMoment();
    }
  }
  if(sameRoom && old.phase==='lobby' && next.phase!=='lobby' && next.game!=='kraken'){
    revealQueue=[{title:'게임 시작!',caption:games[next.game].name}];showNextMoment();
  }
  if(sameRoom && !next.spectating && next.game==='kraken' && next.phase==='end' && old.phase!=='end'){
    revealQueue=[];
    if(next.log.at(-1)?.kind==='noise')revealQueue.push({art:'attack',title:'크라켄 출현',caption:'크라켄이 깨어났습니다!',effect:'attack',duration:1350});
    revealQueue.push(resultMoment(next));showNextMoment();
  }else if(sameRoom && next.game==='kraken' && old.round===next.round && next.log?.length>(old.log?.length??0)){
    const active=$('moment').childElementCount>0;
    for(const e of next.log.slice(old.log?.length??0))revealQueue.push({kind:e.kind,title:labels[e.kind]+' 공개',caption:e.who+' → '+e.target+' · '+e.slot+'번'});
    if(!active)showNextMoment();
  }else if(sameRoom && old.round!==next.round && next.game==='kraken'){
    revealQueue=[];showNextMoment();
  }
  return !old||old.code!==next.code||old.gameVersion!==next.gameVersion;
}
function renderChat(){
  const messages=room?.chat??[];
  const signature=(room?.code??'')+':'+(messages.at(-1)?.id??'');
  if(signature===previousChat)return;
  previousChat=signature;
  const list=$('messages'), follow=list.scrollHeight-list.scrollTop-list.clientHeight<30;
  $('chat-empty').hidden=!!messages.length;
  // Keep previously announced messages in place for readers following the chat.
  const ids=new Set(messages.map(m=>m.id));
  for(const item of [...list.children])if(!ids.has(item.dataset.id))item.remove();
  const existing=new Set([...list.children].map(item=>item.dataset.id));
  const ownName=(room?.viewerName??room?.players[room.me]?.name);
  for(const m of messages){
    if(existing.has(m.id))continue;
    const mine=m.name===ownName;
    const line=el('li',undefined,mine?'my-message':'peer-message');line.dataset.id=m.id;
    const avatar=el('span',[...m.name][0],'chat-avatar');
    avatar.setAttribute('aria-hidden','true');
    const color=[...m.name].reduce((n,c)=>(n*31+c.codePointAt(0))%360,0);
    avatar.style.setProperty('--hue',String(color));
    const body=el('div',undefined,'chat-body'),sender=el('div',undefined,'chat-sender');
    sender.append(el('strong',m.name));if(mine)sender.append(el('small','나'));
    body.append(sender,el('p',m.text));line.append(avatar,body);list.append(line);
  }
  if(follow||messages.at(-1)?.name===(room?.viewerName??room?.players[room.me]?.name))list.scrollTop=list.scrollHeight;
}
let composing=false;
const chatInput=$('chat-text');
chatInput.addEventListener('compositionstart',()=>{composing=true;});
chatInput.addEventListener('compositionend',()=>{composing=false;});
chatInput.addEventListener('keydown',event=>{
  if(event.key!=='Enter')return;
  if(composing||event.isComposing||event.keyCode===229)return;
  event.preventDefault();
  if(!event.repeat)$('chat-form').requestSubmit();
});
document.addEventListener('keydown',event=>{
  if(!room||event.defaultPrevented||event.key!=='Enter'||event.repeat||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]'))return;
  if(event.target!==document.body&&event.target!==document.documentElement)return;
  event.preventDefault();chatInput.focus();
});
$('chat-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const input=$('chat-text'), text=input.value.trim(), current=session;
  if(!text||!room||chatSending||composing)return;
  if(pendingChat?.text!==text)pendingChat={text,id:crypto.randomUUID?.()??'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>Math.floor(Math.random()*16).toString(16))};
  chatSending=true;
  try{
    const result=await request('chat',{...pendingChat,code:current.code},current);
    if(session!==current)return;
    if(input.value.trim()===text)input.value='';
    pendingChat=undefined;
    if(accept(result.room))render();else renderChat();
  }catch(err){if(session===current)status(err.message||'채팅 전송 실패');}
  finally{chatSending=false;}
});
document.querySelector('.brand-name').addEventListener('click',event=>{
  if(room){event.preventDefault();leaveRoom();}
});

async function act(action, fields = {}) {
  if (busy) return;
  busy = true;
  status();
  let refreshAfterFailure = false;
  render();
  try {
    const data = await request(action, { code: session?.code, revision: room?.revision, gameVersion:room?.gameVersion, ...fields });
    if (data.left) { if(practice){location.replace('/');return;}clearSeat();return; }
    if (data.token) {
      rememberName(fields.name);
      $('join-result').hidden=true;
      session = { code: data.room.code, token: data.token };
      sessionStorage.setItem('relay-seat',JSON.stringify(session));
      sessions[session.code] = session;
      localStorage.setItem(storageKey, JSON.stringify(sessions));
      sessionStorage.setItem('relay-room', session.code);
    }
    if (action === 'bid' || action === 'create' || action === 'join') bidDraft = '';
    accept(data.room);
  } catch (error) {
    refreshAfterFailure = error.status === 409;
    if(fields.entry==='invite'||fields.entry==='public'){
      const result=$('join-result');
      result.querySelector('p').textContent=error.status?error.message:'연결할 수 없어요. 잠시 후 다시 시도해 주세요.';
      result.hidden=false;result.scrollIntoView({block:'center'});
      if(error.message?.includes('닉네임'))$('name').focus();
    }
    status(error.status ? error.message : '연결에 실패했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    busy = false;
    render();
    if (session && refreshAfterFailure) void sync();
  }
}

async function sync() {
  if (!session || busy || polling || document.hidden) return;
  const current = session;
  polling = true;
  try {
    const data = await request('state', {}, current);
    if (current !== session) return;
    if (connectionError) status();
    connectionError = false;
    if (data) { if(accept(data.room))render();else renderChat(); }
  } catch (error) {
    if (current !== session) return;
    if (error.status === 401 || error.status === 404) {
      const target=invite;clearSeat();render();
      if(target){invite=target;$('code').value=target;
        if(knownName()){await act('join',{name:knownName(),code:target,entry:'invite'});return;}
        document.body.dataset.gate='intro';
      }else status(error.message);
    } else {
      connectionError = true;
      status('연결이 끊겼습니다. 다시 연결하는 중입니다.');
    }
  } finally {
    polling = false;
  }
}

$('entry').addEventListener('submit', event => {
  event.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  const action = event.submitter?.value || (code ? 'join' : 'create');
  if(action==='create' && $('detail-game').hidden) return;
  if(action==='join' && code.length!==6){
    $('code').setCustomValidity('6자리 방 코드를 입력해 주세요.');
    $('code').reportValidity();
    $('code').setCustomValidity('');
    return;
  }
  void act(action, {name:$('name').value,code,game:selectedGame(),visibility:document.querySelector('[name=visibility]:checked').value,entry:action==='join'&&invite===code?'invite':'code'});
});

for (const input of document.querySelectorAll('[name=game]')) input.addEventListener('change', render);
$('rules-link').addEventListener('click', () => { $('rules').open = true; });
function showJoin(open) {
  $('join-panel').inert = !open;
  $('join-toggle').setAttribute('aria-expanded',String(open));
}
$('join-toggle').addEventListener('click',()=>{
  showJoin($('join-panel').inert);
  if(!$('join-panel').inert) $('code').focus({preventScroll:true});
});
$('code').addEventListener('keydown',event=>{
  if(event.key==='Enter' && !event.isComposing){
    event.preventDefault();
    $('entry').requestSubmit($('join-submit'));
  }
});
if(invite) showJoin(true);
$('join-link').addEventListener('click', event => {
  event.preventDefault();
  showJoin(true);
  $('room-entry').scrollIntoView({ block: 'center' });
  ($('name').value.trim() ? $('code') : $('name')).focus({ preventScroll: true });
});
const shelves = [
  ['정체 추리', ['kraken','werewolf','avalon','coup','saboteur','bang']],
  ['숫자 추리', ['code777','davinci']],
  ['보드 전략', ['quoridor','connect4','othello','stones','fifteen']],
  ['카드·자원', ['dalmuti','splendor']],
  ['주사위·베팅', ['dice','auction','yacht','nothanks']],
  ['순발력', ['halli']],
  ['1인 퍼즐', ['lights']]
];
let activeGenre=null;

const cards=[...document.querySelectorAll('.game-option')];
const normalizedName = text => text.normalize('NFC').replace(/\s+/g,'').toLocaleLowerCase();
function filterLibrary() {
  const query=normalizedName($('game-search').value);
  const difficulty=$('difficulty-filter').value;
  const count=Number($('players-filter').value);
  const budget=Number($('minutes-filter').value);
  const visible=[];
  let matches=0;
  for(const card of cards){
    const input=card.querySelector('input');
    const id=input.value, game=games[id];
    const fits=(!activeGenre || activeGenre.includes(id))
      && normalizedName(game.name).includes(query)
      && (!difficulty || game.difficulty===difficulty)
      && (!count || (count>=game.min && count<=game.max && !(id==='quoridor' && count===3)))
      && (!budget || game.minutes<=budget);
    if(fits) matches++;
    card.hidden=!fits;
    if(!card.hidden) visible.push(input);
  }
  if(visible.length && !visible.some(input=>input.checked)) visible[0].checked=true;
  $('result-count').textContent=matches?'게임 '+matches+'개':'조건에 맞는 게임이 없어요.';
  $('visibility').hidden=!matches;
  $('detail-game').hidden=!matches;
  document.querySelector('.create').hidden=!matches;
  $('rules').hidden=!matches && !room;
  $('rules-link').hidden=!matches && !room;
  render();
}

for (const [name,ids] of [['전체',null], ...shelves]) {
  const control=button(name,()=>{
    activeGenre=ids;
    for(const item of $('genres').children) item.setAttribute('aria-pressed',String(item===control));
    filterLibrary();
  });
  control.setAttribute('aria-pressed',String(ids===null));
  $('genres').append(control);
}
for(let n=1;n<=10;n++) $('players-filter').add(new Option(n+'명',String(n)));
$('game-search').addEventListener('input',filterLibrary);
for(const id of ['difficulty-filter','players-filter','minutes-filter']) $(id).addEventListener('change',filterLibrary);
$('clear-filters').addEventListener('click',()=>{
  for(const id of ['game-search','difficulty-filter','players-filter','minutes-filter']) $(id).value='';
  $('genres').firstElementChild.click();
});
filterLibrary();

const faces = [1,2,3,4,5,6];
for (const cube of document.querySelectorAll('.club-cube')) {
  for (const value of faces) cube.append(dieFace(value));
}
function rememberName(value){
  if(!value?.trim())return;
  sessionStorage.setItem('club-nickname',value.trim());
  localStorage.setItem('club-nickname',value.trim());
}
function knownName(){return sessionStorage.getItem('club-nickname')||localStorage.getItem('club-nickname')||'';}
if (practice || session || knownName()) {
  document.body.dataset.gate='inside';
  $('name').value=knownName();
}
function closeDiceScreen(){
  if(!introOpen)return;
  introOpen=false;
  dieAnimation?.cancel();
  delete document.body.dataset.diceScreen;
  $('nickname-step').hidden=false;
  document.body.dataset.gate='inside';
  window.scrollTo(0,introScroll);
  $('intro-button').focus({preventScroll:true});
}
$('intro-button').addEventListener('click',()=>{
  introScroll=window.scrollY;introOpen=true;
  document.body.dataset.diceScreen='true';
  $('nickname-step').hidden=true;
  $('dice-result').textContent='';
  const cube=$('welcome-die').querySelector('.club-cube');
  cube.style.removeProperty('transform');delete cube.dataset.orientation;
  $('welcome-die').setAttribute('aria-label','주사위 굴리기');
  document.body.dataset.gate='intro';
  window.scrollTo(0,0);
  $('welcome-die').focus({preventScroll:true});
});
window.addEventListener('scroll',()=>{if(introOpen&&window.scrollY>=Math.min(110,innerHeight*.16))closeDiceScreen();},{passive:true});
$('dice-back').addEventListener('click',closeDiceScreen);
$('welcome-die').addEventListener('click',event=>{
  event.preventDefault();
  if(introOpen){
    const value=1+Math.floor(Math.random()*6);
    const cube=$('welcome-die').querySelector('.club-cube');
    const orientations=[[0,0],[0,90],[-90,0],[90,0],[0,-90],[0,180]];
    const [x,y]=orientations[value-1];
    const start=cube.dataset.orientation||'rotateX(-22deg) rotateY(-32deg)';
    dieAnimation?.cancel();
    const end='rotateX('+x+'deg) rotateY('+y+'deg)';
    cube.style.transform=end;cube.dataset.orientation=end;
    const display=()=>{$('dice-result').textContent=value+' 눈';};
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){display();return;}
    $('dice-result').textContent='굴리는 중…';
    dieAnimation=cube.animate([{transform:start},{transform:'rotateX('+(720+x)+'deg) rotateY('+(720+y)+'deg)'}],{duration:650,easing:'cubic-bezier(.18,.75,.36,1)'});
    dieAnimation.finished.then(display,()=>{});
    return;
  }
  $('welcome-die').setAttribute('aria-label','닉네임 입력으로 이동');
  $('welcome-name').focus({preventScroll:true});
  $('nickname-step').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
});
$('nickname-step').addEventListener('submit', async event => {
  event.preventDefault();
  const name=$('welcome-name').value.trim();
  if (!name) { $('welcome-name').value=''; $('welcome-name').reportValidity(); return; }
  $('name').value=name;
  rememberName(name);
  if(invite&&!session){document.body.dataset.gate='inside';await act('join',{code:invite,name,entry:'invite'});return;}
  const origin=$('welcome-die').getBoundingClientRect();
  document.body.dataset.gate='inside';
  window.scrollTo(0,0);
  const target=document.querySelector('.brand .club-cube');
  const end=target.parentElement.getBoundingClientRect();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const flyer=$('welcome-die').cloneNode(true);
    flyer.removeAttribute('id'); flyer.removeAttribute('href'); flyer.setAttribute('aria-hidden','true');
    flyer.className='die-flight';
    Object.assign(flyer.style,{left:origin.left+'px',top:origin.top+'px',width:origin.width+'px',height:origin.height+'px'});
    document.body.append(flyer);
    document.body.classList.add('arriving');
    const dy=end.top+(end.height-target.offsetHeight)/2-origin.top;
    const animation=flyer.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(end.left-origin.left)+'px,'+dy+'px) scale('+target.offsetWidth/origin.width+')'}],{duration:850,easing:'cubic-bezier(.3,.05,.2,1)',fill:'forwards'});
    await animation.finished;
    flyer.remove(); document.body.classList.remove('arriving');
  }
  document.querySelector('.library-heading h1').focus({preventScroll:true});
});
render();
if(invite&&!session&&knownName())void act('join',{name:knownName(),code:invite,entry:'invite'});
$('return-home').onclick=()=>{invite='';$('code').value='';history.replaceState(null,'','/');$('join-result').hidden=true;showJoin(false);status();window.scrollTo(0,0);void loadRooms();};
let listingRequest=0;
async function loadRooms(){
  if(room||practice||document.hidden)return;
  const id=++listingRequest,list=$('public-rooms');
  try{
    const response=await fetch('/api/room?list=public',{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error();const data=await response.json();if(id!==listingRequest||room)return;
    const rows=data.rooms.map(r=>{
      const row=el('div',undefined,'recruit-row'),join=button('입장',()=>{
        const name=$('name').value.trim();if(!name){$('name').focus();$('name').reportValidity();return;}
        void act('join',{name,code:r.code,entry:'public'}).then(loadRooms);
      });
      join.setAttribute('aria-label',(games[r.game]?.name??r.game)+' '+r.code+' 입장');
      row.append(el('strong',games[r.game]?.name??r.game),el('small',r.code),el('span',r.people+' / '+r.max+'명'),join);return row;
    });
    list.replaceChildren(...rows);$('empty-rooms').hidden=rows.length>0;
  }catch{if(id===listingRequest&&!room){list.textContent='모집 목록을 불러오지 못했어요. 새로고침해 주세요.';$('empty-rooms').hidden=true;}}
}
$('refresh-rooms').onclick=loadRooms;
$('make-public').onclick=()=>{
  document.querySelector('[name=visibility][value=public]').checked=true;
  if($('detail-game').hidden)$('clear-filters').click();
  $('room-entry').scrollIntoView({block:'center'});document.querySelector('button.create').focus({preventScroll:true});
};
void loadRooms();setInterval(loadRooms,10000);
const resume=()=>{if(!document.hidden){void sync();void loadRooms();}};
window.addEventListener('pageshow',resume);window.addEventListener('online',resume);
void sync();
setInterval(sync,practice&&demoGame!=='kraken'?650:2000);
document.addEventListener('visibilitychange',resume);

