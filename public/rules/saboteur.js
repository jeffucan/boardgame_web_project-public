import {shuffle,seats,option,panel,finish,name,announce} from './table-utils.js';

const steps=[[0,-1],[1,0],[0,1],[-1,0]],goals=['8,-2','8,0','8,2'],tools=['곡괭이','수레','등불'];
const miners='금광꾼',sab='방해꾼';
const position=(key,d)=>{const [x,y]=key.split(',').map(Number);return [x+steps[d][0],y+steps[d][1]].join(',');};
const rotated=m=>(m>>2)|((m&3)<<2);
const copies=(card,n)=>Array(n).fill(card);
const start='0,0';
function deck(){
  const roads=[[15,5],[7,5],[11,5],[5,4],[10,4],[3,4],[9,4]].flatMap(([m,n])=>copies('p'+m,n));
  const ends=[1,2,3,9,5,10,7,11,15].map(m=>'d'+m);
  const actions=['b0','b1','b2'].flatMap(c=>copies(c,3)).concat(['r0','r1','r2'].flatMap(c=>copies(c,2)),['r01','r02','r12'],copies('map',6),copies('fall',3));
  return shuffle([...roads,...ends,...actions]);
}
export function mineCard(card){
  if(card[0]==='p'||card[0]==='d')return card[0]==='p'?'통로':'막힌 통로';
  if(card==='map')return '지도';if(card==='fall')return '낙석';
  return card.slice(1).split('').map(i=>tools[i]).join('/')+(card[0]==='b'?' 고장':' 수리');
}
function deal(s,first){
  const t=s.table,n=s.players.length,bad=[1,1,2,2,3,3,3,4][n-3];
  const stock=deck(),length=n<=5?6:n<=7?5:4;
  Object.assign(t,{roles:shuffle([...copies(sab,bad),...copies(miners,n+1-bad)]).slice(0,n),
    secrets:shuffle(['gold','rock1','rock2']),open:[],seen:seats(n).map(()=>[]),blocked:seats(n).map(()=>[]),
    board:{[start]:{mask:15}},hands:seats(n).map(()=>stock.splice(0,length)),stock,stage:'dig',last:first,offer:[],draft:[],recent:[]});
  s.turn=first;
}
export function startMine(s){
  s.phase='play';s.round=1;s.table={scores:Array(s.players.length).fill(0),gold:shuffle([...copies(1,16),...copies(2,8),...copies(3,4)])};deal(s,0);
}
// Every connected tunnel joins its entrances. Each entrance on a dead end stops independently.
function reachable(board){
  const reached=new Set([start]),queue=[start];
  for(let n=0;n<queue.length;n++){
    const key=queue[n],tile=board[key];if(tile.dead)continue;
    steps.forEach((_,d)=>{
      const near=position(key,d),other=board[near];
      if(!(tile.mask&(1<<d))||!other||!(other.mask&(1<<((d+2)%4)))||reached.has(near))return;
      reached.add(near);queue.push(near);
    });
  }
  return reached;
}
function frontier(t,reached){
  const out=new Set();
  for(const k of reached){
    const tile=t.board[k];if(tile.dead)continue;
    steps.forEach((_,d)=>{const near=position(k,d);if((tile.mask&(1<<d))&&!t.board[near]&&!goals.includes(near))out.add(near);});
  }
  return [...out];
}
function fits(t,k,mask,reached){
  let connected=false;
  for(let d=0;d<4;d++){
    const near=position(k,d),tile=t.board[near];if(!tile)continue;
    const here=Boolean(mask&(1<<d)),there=Boolean(tile.mask&(1<<((d+2)%4)));
    if(here!==there)return false;
    if(here&&reached.has(near)&&!tile.dead)connected=true;
  }
  return connected;
}
function reveal(t){
  let changed=true;
  while(changed){
    changed=false;const reached=reachable(t.board);
    for(let i=0;i<3;i++){
      if(t.open.includes(i))continue;
      const k=goals[i],ports=steps.map((_,d)=>{
        const n=position(k,d),tile=t.board[n];return Boolean(tile&&!tile.dead&&reached.has(n)&&(tile.mask&(1<<((d+2)%4))));
      });
      if(!ports.some(Boolean))continue;
      t.open.push(i);if(t.secrets[i]==='gold')return true;
      const m=t.secrets[i]==='rock1'?3:9;
      const rating=mask=>steps.reduce((sum,_,d)=>{
        const tile=t.board[position(k,d)],entrance=Boolean(mask&(1<<d));
        return sum+(ports[d]&&entrance?8:0)+(tile&&Boolean(tile.mask&(1<<((d+2)%4)))===entrance?1:0);
      },0);
      t.board[k]={mask:rating(m)>=rating(rotated(m))?m:rotated(m)};changed=true;
    }
  }
  return false;
}
function between(s){
  const t=s.table;
  if(s.round===3){const high=Math.max(...t.scores);return finish(s,seats(t.scores.length).filter(i=>t.scores[i]===high));}
  t.stage='next';s.turn=(t.last+1)%t.roles.length;
}
function endRound(s,found){
  const t=s.table,n=t.roles.length;t.stage='reward';
  announce(t,s.round+'라운드 · '+(found?'금광 발견':'굴착 종료'),found?'금광꾼이 금을 나눕니다.':'금까지 이어지는 통로가 없습니다.',t.roles.map((r,j)=>name(s,j)+' · '+r));
  if(!found){
    const bad=t.roles.filter(r=>r===sab).length,points=bad===1?4:bad===4?2:3;
    t.roles.forEach((r,j)=>{
      if(r!==sab)return;
      t.scores[j]+=points;
      let left=points;
      for(const v of [3,2,1])while(left>=v&&t.gold.includes(v)){t.gold.splice(t.gold.indexOf(v),1);left-=v;}
    });return between(s);
  }
  t.draft=seats(n).map(j=>(t.last-j+n)%n).filter(j=>t.roles[j]===miners);
  t.offer=t.gold.splice(0,t.draft.length);s.turn=t.draft[0];
}
export function minePanel(s,i){
  const t=s.table,p=panel(s.phase==='end'?s.winners.map(j=>name(s,j)).join(', ')+' 승리':s.round+' / 3라운드');
  const active=s.phase==='play'&&s.turn===i,revealed=t.stage!=='dig'||s.phase==='end';
  p.mine={board:t.board,goals:goals.map((k,j)=>({k,open:t.open.includes(j),kind:t.open.includes(j)||t.seen[i].includes(j)||revealed?(t.secrets[j]==='gold'?'금':'돌'):null})),
    role:t.roles[i],hand:[...t.hands[i]],blocked:t.blocked,scores:revealed&&s.phase==='end'?t.scores:null,personal:t.scores[i],stage:t.stage,deck:t.stock.length,
    roles:revealed?t.roles:null,sizes:t.hands.map(h=>h.length),recent:t.recent??[]};
  if(!active)return p;
  if(t.stage==='next'){p.options.push(option('next','다음 라운드 시작'));return p;}
  if(t.stage==='reward'){[...new Set(t.offer)].forEach(v=>p.options.push(option('gold:'+v,'금 '+v+'개 선택')));return p;}
  const reached=reachable(t.board),spaces=frontier(t,reached),placements=new Map();
  for(const [slot,c] of t.hands[i].entries()){
    const add=(a,label)=>p.options.push(option(slot+':'+a,label));
    add('discard','이 카드 버리기');
    if(c[0]==='p'||c[0]==='d'){
      if(t.blocked[i].length)continue;
      const m=Number(c.slice(1));
      for(const mask of new Set([m,rotated(m)])){
        if(!placements.has(mask))placements.set(mask,spaces.filter(k=>fits(t,k,mask,reached)));
        for(const k of placements.get(mask))add('dig:'+mask+':'+k,k+'에 놓기');
      }
    }else if(c==='map')goals.forEach((_,g)=>{if(!t.open.includes(g))add('map:'+g,(g+1)+'번 목표 확인');});
    else if(c==='fall')Object.keys(t.board).forEach(k=>{if(k!==start&&!goals.includes(k))add('fall:'+k,k+' 통로 제거');});
    else t.blocked.forEach((list,j)=>{
      for(const tool of c.slice(1)){
        const repair=c[0]==='r';if(list.includes(tool)!==repair)continue;
        add('tool:'+j+':'+tool,name(s,j)+' · '+tools[tool]+(repair?' 수리':' 고장'));
      }
    });
  }
  return p;
}
export function mineMove(s,i,key){
  const t=s.table,n=t.roles.length;
  if(key==='next'){s.round++;deal(s,s.turn);return;}
  const bits=key.split(':');
  if(bits[0]==='gold'){
    const v=Number(bits[1]);t.scores[i]+=v;t.offer.splice(t.offer.indexOf(v),1);t.draft.shift();
    if(t.draft.length){s.turn=t.draft[0];return;}return between(s);
  }
  const [slot,action,a,b]=bits,[c]=t.hands[i].splice(Number(slot),1);t.last=i;
  let log='카드 한 장 버림';
  if(action==='dig')log=b+'에 '+mineCard(c)+' 설치';
  if(action==='fall')log=a+'에 낙석';
  if(action==='map')log='지도 사용';
  if(action==='tool')log=name(s,Number(a))+'의 '+tools[b]+(c[0]==='b'?' 고장':' 수리');
  t.recent=[...(t.recent??[]),name(s,i)+' · '+log].slice(-12);
  if(action==='dig')t.board[b]={mask:Number(a),dead:c[0]==='d'};
  if(action==='fall')delete t.board[a];
  if(action==='map'&&!t.seen[i].includes(Number(a)))t.seen[i].push(Number(a));
  if(action==='tool'){
    if(c[0]==='b')t.blocked[a].push(b);else t.blocked[a]=t.blocked[a].filter(v=>v!==b);
  }
  if(t.stock.length)t.hands[i].push(t.stock.pop());
  if(action==='dig'&&reveal(t))return endRound(s,true);
  if(t.hands.every(h=>!h.length))return endRound(s,false);
  do{s.turn=(s.turn+1)%n;}while(!t.hands[s.turn].length);
}
