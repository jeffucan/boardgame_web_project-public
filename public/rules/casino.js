import {seats,shuffle,die,first,option,panel,finish,name,result,announce} from './table-utils.js';
const dollars=v=>'$'+v.toLocaleString('en-US');
const cards=['레이즈','덫','속임수'];
const casinos=['골든 너깃','시저스 팰리스','더 미라지','사하라','룩소르','서커스 서커스'];
const casinoName=face=>face+'번 카지노 · '+casinos[face-1];
const chips=[5000,10000,20000,50000];
export function startCasino(s){
  const n=s.players.length;
  s.phase='play';s.round=1;s.turn=s.practice?0:first(n);
  s.table={scores:seats(n).map(()=>0),history:[]};
  const t=s.table;
  if(s.game==='dice'){
    t.bank=shuffle([6,8,8,6,6,5,5,5,5].flatMap((count,i)=>Array(count).fill((i+1)*10000)));
    t.bills=seats(n).map(()=>0);t.first=s.turn;
    diceRound(s);
  }else{
    const count=[7,9,10,12][n-3];
    t.order=seats(n).map(i=>(s.turn+i)%n);t.position=seats(n).map(i=>2*i);
    t.chips=Array(count).fill(0);vabRound(s);
  }
}
function diceRound(s){
  const t=s.table,n=s.players.length;
  t.own=Array(n).fill(8);t.white=Array(n).fill(n===2?4:n<=4?2:0);
  t.board=seats(6).map(()=>Array(n+1).fill(0));t.roll=null;
  if(n===3)for(let j=0;j<2;j++)t.board[die()-1][n]++;
  t.prizes=seats(6).map(()=>{const bills=[];let sum=0;while(sum<50000&&t.bank.length){const v=t.bank.shift();bills.push(v);sum+=v;}return bills.sort((a,b)=>b-a);});
  s.turn=t.first;t.stage='주사위 굴리기';
}
function scoreDice(s){
  const t=s.table,n=s.players.length;
  const totalsBefore=[...t.scores];
  t.board.forEach((row,k)=>{
    const order=seats(n+1).filter(i=>row[i]>0&&row.filter(x=>x===row[i]).length===1).sort((i,j)=>row[j]-row[i]);
    t.prizes[k].forEach((v,i)=>{
      const seat=order[i];
      if(seat===undefined||seat===n)t.bank.push(v);
      else{t.scores[seat]+=v;t.bills[seat]++;}
      if(seat!==undefined)t.history.push(s.round+'R · '+casinoName(k+1)+' · '+(seat===n?'중립':name(s,seat))+' '+dollars(v));
    });
  });
  const earnings=t.scores.map((score,i)=>score-totalsBefore[i]);
  t.settlement={round:s.round,earnings};
  announce(t,s.round+'라운드 정산','이번 라운드 수익과 누적 상금',
    earnings.map((amount,i)=>name(s,i)+' · 이번 '+dollars(amount)+' · 누적 '+dollars(t.scores[i])));
  if(s.round===4){
    const high=Math.max(...t.scores), top=seats(n).filter(i=>t.scores[i]===high);
    finish(s,top.filter(i=>t.bills[i]===Math.max(...top.map(j=>t.bills[j]))));
  }else{s.round++;t.first=(t.first+1)%n;diceRound(s);}
}
function vabRound(s){
  const t=s.table;
  t.stage='칩 놓기';t.step=0;t.cards=t.chips.map(()=>[]);s.turn=t.order[0];
}
function scoreVab(s){
  const t=s.table;
  t.chips.forEach((pot,k)=>{
    const occupants=t.order.filter(j=>t.position[j]===k);
    if(!occupants.length)return;
    const laid=t.cards[k],value=pot*(1+laid.filter(c=>c.kind===cards[0]).length);
    const traps=laid.filter(c=>c.kind===cards[1]).map(c=>c.owner);
    for(const j of occupants){
      const others=traps.filter(i=>i!==j);
      for(const i of others.length?others:[j])t.scores[i]+=value;
    }
    if(laid.length)t.history.push(s.round+'R · 테이블 '+(k+1)+' · '+laid.map(c=>name(s,c.owner)+' '+c.kind).join(', '));
  });
  if(s.round===4)return finish(s,t.order.filter(i=>t.scores[i]===Math.max(...t.scores)));
  const previous=[...t.order];t.order.sort((i,j)=>t.scores[j]-t.scores[i]||previous.indexOf(j)-previous.indexOf(i));
  s.round++;vabRound(s);
}
export function casinoPanel(s,i){
  const t=s.table,me=s.turn===i&&s.phase==='play';
  const p=panel(s.round+' / 4라운드 · '+t.stage);
  if(s.game==='dice'){
    p.casinoBoard=t.board;
    p.earnings={totals:t.scores,latest:t.settlement};
    p.dice={own:t.own[i],neutral:t.white[i],cash:t.scores[i],bills:t.bills[i],roll:t.roll};
    p.notes.push('내 주사위 '+t.own[i]+'개 · 중립 주사위 '+t.white[i]+'개','내 상금 '+dollars(t.scores[i])+' · 지폐 '+t.bills[i]+'장');
    if(t.roll){
      p.notes.push('개인 주사위 · '+(t.roll.own.join('  ')||'없음'),'중립 주사위 · '+(t.roll.white.join('  ')||'없음'));
      if(me)p.options=[...new Set([...t.roll.own,...t.roll.white])].sort().map(f=>option(f,casinoName(f)+'에 배치'));
    }else if(me)p.options=[option('roll','주사위 굴리기')];
    t.board.forEach((r,k)=>p.zones.push([casinoName(k+1),t.prizes[k].map(dollars).join(' + '),r.flatMap((v,j)=>v?[(j===s.players.length?'중립':name(s,j))+' '+v+'개']:[]).join(' · ')||'주사위 없음']));
  }else{
    const used=t.cards.flat().filter(c=>c.owner===i).map(c=>c.kind);
    const available=cards.filter(c=>!used.includes(c));
    p.ring={
      stage:t.stage,order:t.order,positions:t.position,scores:t.scores,
      stake:chips[s.round-1],pots:t.chips,
      laid:t.cards.map((stack,k)=>stack.map(c=>({
        owner:c.owner,kind:c.owner===i||(s.phase==='end'&&t.position.includes(k))?c.kind:null
      })))
    };
    p.hand=available;p.placement=t.stage==='칩 놓기'||t.stage==='행동 카드 놓기';
    p.notes.push('내 행동 카드 · '+(available.join(' / ')||'모두 놓음'),'차례 순서 · '+t.order.map(j=>name(s,j)).join(' → '));
    t.chips.forEach((v,k)=>{
      const open=s.phase==='end'&&t.position.includes(k);
      p.zones.push(['테이블 '+(k+1),'판돈 '+v.toLocaleString(),t.cards[k].map(c=>name(s,c.owner)+' · '+(c.owner===i||open?c.kind:'뒷면')).join(' / ')||'행동 카드 없음','게임 말 · '+(t.order.filter(j=>t.position[j]===k).map(j=>name(s,j)).join(', ')||'없음')]);
      if(!me)return;
      if(t.stage==='칩 놓기')p.options.push(option(k,(k+1)+'번 테이블에 '+chips[s.round-1].toLocaleString()+' 놓기'));
      if(t.stage==='행동 카드 놓기')for(const c of available)p.options.push(option(k+'-'+cards.indexOf(c),(k+1)+'번 테이블 · '+c));
    });
    if(me&&t.stage==='게임 말 이동')p.options=seats(5).map(d=>option(d,(d?d+'칸 이동':'그대로')+' · '+((t.position[i]+d)%t.chips.length+1)+'번 테이블'));
    p.notes.push(t.order.map(j=>name(s,j)+' '+t.scores[j].toLocaleString()).join(' / '));
  }
  p.journal=t.history.slice(-12);return result(s,p);
}
export function casinoMove(s,i,key){
  const t=s.table,n=s.players.length;
  if(s.game==='dice'){
    if(key==='roll'){t.roll={own:seats(t.own[i]).map(die),white:seats(t.white[i]).map(die)};t.stage='카지노 선택';return;}
    const f=Number(key);
    for(const [kind,seat] of [['own',i],['white',n]]){
      const count=t.roll[kind].filter(x=>x===f).length;t[kind][i]-=count;t.board[f-1][seat]+=count;
    }
    t.roll=null;t.stage='주사위 굴리기';
    if(t.own.some(Boolean)||t.white.some(Boolean)){do{s.turn=(s.turn+1)%n;}while(!t.own[s.turn]&&!t.white[s.turn]);}
    else scoreDice(s);
    return;
  }
  if(t.stage==='칩 놓기')t.chips[Number(key)]+=chips[s.round-1];
  else if(t.stage==='행동 카드 놓기'){
    const [k,c]=key.split('-').map(Number);t.cards[k].push({kind:cards[c],owner:i});
  }else t.position[i]=(t.position[i]+Number(key))%t.chips.length;
  t.step++;
  const cycles=t.stage==='칩 놓기'?5-s.round:t.stage==='행동 카드 놓기'?3:1;
  if(t.step===cycles*n){
    if(t.stage==='게임 말 이동')return scoreVab(s);
    t.stage=t.stage==='칩 놓기'?'행동 카드 놓기':'게임 말 이동';t.step=0;
  }
  s.turn=t.order[t.step%n];
}
