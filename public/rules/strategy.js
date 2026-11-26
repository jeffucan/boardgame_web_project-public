import {announce} from './table-utils.js';
import {randomInt} from './random.js';

const range = n => Array.from({length:n}, (_, i) => i);
const zeros = n => Array(n).fill(0);
const sum = a => a.reduce((x,y) => x+y, 0);
const valid = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
function shuffle(list) {
  for (let i=list.length-1; i>0; i--) {
    const j=randomInt(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

function gemCard(tier, color, variant) {
  const cost=zeros(5);
  cost[(color+1+variant%2)%5] = tier + 1;
  cost[(color+3)%5] += tier + variant%3;
  cost[(color+4)%5] += variant%2;
  return {color, cost, points:tier-1+(variant%3===2?1:0)};
}
export function nobleRequirements(id,edition){
  const c=id%5,need=zeros(5);
  need[c]=need[(c+1)%5]=edition===2&&id<5?4:3;
  if(id>=5)need[(c+2)%5]=3;
  return need;
}
function gems(n) {
  const decks=[1,2,3].map(t=>shuffle(range(30).map(i=>gemCard(t,i%5,Math.floor(i/5)))));
  return {
    decks, market:decks.flatMap(d=>d.splice(0,4)), bank:[...Array(5).fill([0,0,4,5,7][n]),5],
    holdings:range(n).map(()=>({tokens:zeros(6),bonus:zeros(5),points:0,reserved:[]})),
    nobles:shuffle(range(10)).slice(0,n+1), nobleEdition:2, patrons:range(n).map(()=>[]), discard:false, closing:false,
  };
}
function dal(n, seats=range(n)) {
  const deck=shuffle([...range(12).flatMap(i=>Array(i+1).fill(i+1)),13,13]);
  const hands=range(n).map(()=>zeros(14));
  deck.forEach((rank,i)=>hands[seats[i%n]][rank]++);
  return {hands, seats, deal:1, tax:null, pile:null, lead:null, passed:[], order:[]};
}
function wolves(n) {
  const deck=shuffle(['늑대인간','늑대인간','예언자','강도','말썽쟁이',...Array(n-2).fill('마을주민')]);
  const roles=deck.slice(0,n);
  return {original:roles,roles:[...roles],center:deck.slice(n),notes:Array(n).fill(''),
    commands:Array(n).fill(null),votes:Array(n).fill(null),stage:'night',match:crypto.randomUUID()};
}

export const strategyGames = {splendor:gems,dalmuti:dal,werewolf:wolves};
export function startStrategy(s) {
  s.phase='play';
  s.turn=s.game==='werewolf'?null:0;
  s.table=strategyGames[s.game](s.players.length);
}
function gemTurn(s,i,a,b) {
  const t=s.table, h=t.holdings[i];
  if(t.discard) {
    if(a!=='discard'||!valid(b.color,6)||!h.tokens[b.color]) return '반납할 보석을 선택하세요.';
    h.tokens[b.color]--; t.bank[b.color]++;
  } else if(a==='take') {
    const colors=b.colors;
    if(!Array.isArray(colors)||!colors.length||colors.length>3||colors.some(c=>!valid(c,5)||!t.bank[c])) return '가져갈 보석을 확인하세요.';
    const distinct=new Set(colors).size;
    const pair=colors.length===2&&distinct===1&&t.bank[colors[0]]>=4;
    if(!pair && (distinct!==colors.length||colors.length!==Math.min(3,t.bank.slice(0,5).filter(Boolean).length))) return '다른 색 3개 또는 4개 이상 남은 한 색에서 2개를 고르세요.';
    for(const c of colors){h.tokens[c]++;t.bank[c]--;}
  } else if(a==='reserveDeck'){
    if(!valid(b.tier,t.decks.length)||!t.decks[b.tier].length||h.reserved.length>=3)return '예약할 더미를 다시 선택하세요.';
    h.reserved.push(t.decks[b.tier].pop());
    if(t.bank[5]){h.tokens[5]++;t.bank[5]--;}
  } else if(a==='buy'||a==='reserve') {
    const personal=b.personal===true;
    const source=personal?h.reserved:t.market;
    if(!valid(b.slot,source.length)||!source[b.slot]) return '카드를 다시 선택하세요.';
    const card=source[b.slot];
    if(a==='reserve') {
      if(personal||h.reserved.length>=3) return '예약은 공개 카드만 최대 3장까지 가능합니다.';
      h.reserved.push(card);
      if(t.bank[5]){h.tokens[5]++;t.bank[5]--;}
    } else {
      const need=card.cost.map((v,c)=>Math.max(0,v-h.bonus[c]));
      const gold=sum(need.map((v,c)=>Math.max(0,v-h.tokens[c])));
      if(gold>h.tokens[5]) return '구매할 보석이 부족합니다.';
      need.forEach((v,c)=>{const paid=Math.min(v,h.tokens[c]);h.tokens[c]-=paid;t.bank[c]+=paid;});
      h.tokens[5]-=gold;t.bank[5]+=gold;h.bonus[card.color]++;h.points+=card.points;
    }
    if(personal) source.splice(b.slot,1);
    else source[b.slot]=t.decks[Math.floor(b.slot/4)].pop()??null;
  } else if(a!=='pass') return '가능한 행동을 선택하세요.';
  t.discard=sum(h.tokens)>10;
  if(t.discard) return;
  const noble=t.nobles.findIndex(id=>nobleRequirements(id,t.nobleEdition).every((need,c)=>h.bonus[c]>=need));
  if(noble>=0){
    const [id]=t.nobles.splice(noble,1);
    t.patrons??=range(s.players.length).map(()=>[]);
    t.patrons[i].push(id);h.points+=3;
    announce(t,'귀족 방문',s.players[i].name+' · 위신 3점 획득');
  }
  t.closing ||= h.points>=15;
  s.turn=(i+1)%s.players.length;
  if(s.turn===0 && t.closing) {
    const high=Math.max(...t.holdings.map(p=>p.points));
    const fewest=Math.min(...t.holdings.filter(p=>p.points===high).map(p=>sum(p.bonus)));
    s.winners=range(s.players.length).filter(j=>t.holdings[j].points===high&&sum(t.holdings[j].bonus)===fewest);
    s.phase='end';
  }
}
function nextDeal(s) {
  const table=dal(s.players.length,[...s.table.order]);
  table.deal=s.table.deal+1;
  const seats=table.seats;
  const last=seats.length-1;
  const revolutionary=table.hands.findIndex(h=>h[13]===2);
  if(revolutionary>=0) {
    if(revolutionary===seats[last]) seats.reverse();
    table.tax=revolutionary===seats[0]&&revolutionary===s.table.order[last]?'대혁명 · 좌석 순서 반전, 세금 면제':'혁명 · 세금 면제';
  } else {
    for(const [high,low,count] of [[seats[0],seats[last],2],[seats[1],seats[last-1],1]]){
      const upper=table.hands[high], lower=table.hands[low];
      const give=[],receive=[];
      for(let k=0;k<count;k++){
        const best=lower.findIndex(Boolean),weakest=upper.findLastIndex(Boolean);
        lower[best]--;upper[weakest]--;give.push(best);receive.push(weakest);
      }
      give.forEach(r=>upper[r]++);receive.forEach(r=>lower[r]++);
    }
    table.tax='세금 교환 완료 · 1위와 최하위는 2장, 2위와 차하위는 1장';
  }
  s.phase='play';s.turn=seats[0];s.table=table;delete s.winners;
}
function dalTurn(s,i,a,b) {
  const t=s.table, h=t.hands[i], n=t.hands.length;
  if(a==='pass'&&t.pile) t.passed.push(i);
  else if(a==='playCards') {
    const {rank,count,jokers}=b;
    if(!Number.isInteger(rank)||rank<1||rank>13||!Number.isInteger(count)||count<1||count>h[rank]||
      !valid(jokers,3)||jokers>h[13]||(rank===13&&jokers)) return '손에 있는 카드 수를 확인하세요.';
    if(t.pile&&(t.pile.count!==count+jokers||rank>=t.pile.rank)) return '같은 장수로 더 낮은 숫자를 내세요.';
    h[rank]-=count;h[13]-=jokers;
    t.pile={rank,count:count+jokers};t.lead=i;
    if(!sum(h)) t.order.push(i);
  } else return '새 판에서는 먼저 카드를 내세요.';
  if(t.order.length===n-1) {
    t.order.push(t.hands.findIndex(hand=>sum(hand)>0));s.phase='end';s.winners=[t.order[0]];return;
  }
  const nextSeat=j=>t.seats[(t.seats.indexOf(j)+1)%n];
  const eligible=j=>sum(t.hands[j])>0&&!t.passed.includes(j)&&j!==t.lead;
  if(!range(n).some(eligible)){
    s.turn=t.lead;
    while(!sum(t.hands[s.turn])) s.turn=nextSeat(s.turn);
    t.passed=[];t.pile=null;t.lead=null;
  } else {
    do {s.turn=nextSeat(s.turn);} while(!eligible(s.turn));
  }
}
function night(s,i,a,b) {
  const t=s.table,n=t.roles.length;
  const other=j=>valid(j,n)&&j!==i;
  if(t.stage==='night' && a==='night' && t.commands[i]===null) {
    const role=t.original[i];
    const choices=b.targets;
    if(!Array.isArray(choices)||choices.length>2||new Set(choices).size!==choices.length) return '대상을 확인하세요.';
    const [x,y]=choices;
    let ok=choices.length===0;
    if(role==='예언자') ok ||= choices.length===1&&other(x)||choices.length===2&&choices.every(j=>valid(j-n,3));
    if(role==='강도') ok ||= choices.length===1&&other(x);
    if(role==='말썽쟁이') ok ||= choices.length===2&&choices.every(other);
    if(!ok) return '역할에 맞는 대상을 선택하세요.';
    t.commands[i]=choices;
    if(t.commands.some(c=>c===null)) return;
    t.original.forEach((r,j)=>{
      if(r==='늑대인간'){
        const friend=t.original.findIndex((v,k)=>k!==j&&v===r);
        t.notes[j]=friend<0?'홀로 깨어났습니다. 중앙 첫 카드 · '+t.center[0]:'동료 늑대 · '+s.players[friend].name;
      }
      if(r==='예언자') t.notes[j]=t.commands[j].map(k=>k<n?s.players[k].name+' · '+t.original[k]:'중앙 '+(k-n+1)+' · '+t.center[k-n]).join(' / ');
    });
    const thief=t.original.indexOf('강도');
    if(thief>=0&&t.commands[thief].length){
      const k=t.commands[thief][0];[t.roles[k],t.roles[thief]]=[t.roles[thief],t.roles[k]];
      t.notes[thief]='교환 직후 내 역할 · '+t.roles[thief];
    }
    const prank=t.original.indexOf('말썽쟁이');
    if(prank>=0&&t.commands[prank].length){
      const [j,k]=t.commands[prank];[t.roles[j],t.roles[k]]=[t.roles[k],t.roles[j]];
      t.notes[prank]=s.players[j].name+' ↔ '+s.players[k].name+' 교환 완료';
    }
    t.stage='day';
  } else if(t.stage==='day'&&a==='vote'&&other(b.target)&&t.votes[i]===null){
    t.votes[i]=b.target;
    if(t.votes.includes(null)) return;
    const tally=zeros(n);t.votes.forEach(v=>tally[v]++);
    const high=Math.max(...tally);
    t.out=range(n).filter(j=>high>=2&&tally[j]===high);
    const village=t.out.some(j=>t.roles[j]==='늑대인간')||(!t.roles.includes('늑대인간')&&!t.out.length);
    s.winners=range(n).filter(j=>village?(t.roles[j]!=='늑대인간'):(t.roles[j]==='늑대인간'));
    s.phase='end';
  } else return '현재 단계와 제출 상태를 확인하세요.';
}
export function strategyMove(s,i,a,b){
  if(s.game==='dalmuti'&&s.phase==='end'&&i===0&&a==='dealAgain') return nextDeal(s);
  if(s.phase!=='play') return '게임 진행 중에만 가능합니다.';
  if(s.game==='werewolf'){
    const stage=s.table.stage;
    const issue=night(s,i,a,b);
    if(!issue&&(stage!==s.table.stage||s.phase==='end')){
      announce(s.table,s.phase==='end'?'투표 종료':'아침이 밝았어요',s.phase==='end'?'모든 투표가 끝났어요.':'토론한 뒤 의심되는 사람을 지목하세요.');
      s.table.events.at(-1).recap=true;
    }
    return issue;
  }
  if(s.turn!==i) return '현재 차례가 아닙니다.';
  const actions={take:'보석 가져감',buy:'개발 카드 구매',reserve:'개발 카드 한 장 예약',reserveDeck:'더미에서 비공개로 카드 예약',discard:'보석 반환',pass:'차례 넘김',playCards:'카드를 냄'};
  const previousEvent=s.table.events?.at(-1)?.id;
  const issue=s.game==='splendor'?gemTurn(s,i,a,b):dalTurn(s,i,a,b);
  if(!issue&&Object.hasOwn(actions,a)&&previousEvent===s.table.events?.at(-1)?.id){
    const caption=a==='playCards'?b.rank+'번 카드 '+(b.count+b.jokers)+'장 냄':actions[a];
    announce(s.table,s.players[i].name,caption);
    s.table.events.at(-1).recap=true;
  }
  return issue;
}
export function strategyView(s,i,code,revision){
  const {table:t,players,...rest}=s;
  const result={...rest,code,revision,me:i,players:players.map((p,j)=>({name:p.name,host:j===0}))};
  if(!t) return result;
  result.events=t.events?.slice();
  if(s.game==='splendor'){
    const {decks,holdings,...publicTable}=t;
    result.table={...publicTable,deckCounts:decks.map(deck=>deck.length),holdings:holdings.map((p,j)=>({...p,reserved:j===i?p.reserved:p.reserved.map(()=>null)}))};
    result.scores=holdings.map(p=>p.points);
  } else if(s.game==='dalmuti'){
    const {hands,...board}=t;
    result.table={...board,hand:hands[i],sizes:hands.map(sum)};
  } else {
    result.table={stage:t.stage,match:t.match,role:t.original[i],note:t.notes[i],submitted:(t.stage==='night'?t.commands:t.votes)[i]!==null};
    if(s.phase==='end') Object.assign(result.table,{roles:t.roles,votes:t.votes,out:t.out,center:t.center});
  }
  return result;
}
