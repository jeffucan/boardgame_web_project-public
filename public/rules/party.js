import {seats,shuffle,panel,option,finish,result} from './table-utils.js';
const fruit=['딸기','바나나','자두','라임'];
function halliStart(s){
  s.phase='play';s.turn=0;
  const deck=shuffle(fruit.flatMap((_,f)=>[1,1,1,1,1,2,2,2,3,3,3,4,4,5].map(n=>({f,n}))));
  s.table={hands:s.players.map((_,i)=>deck.filter((_,j)=>j%s.players.length===i)),piles:s.players.map(()=>[]),rang:[],message:''};
}
function halliView(s,i){
  const t=s.table,p=panel('같은 과일이 정확히 다섯 개면 종을 치세요',[t.message].filter(Boolean));
  p.fruit=t.piles.map(stack=>stack.at(-1)??null);
  p.zones=s.players.map((pl,j)=>[pl.name,p.fruit[j]?fruit[p.fruit[j].f]+' × '+p.fruit[j].n:'카드 뒷면','남은 카드 '+t.hands[j].length+'장']);
  if(i>=0&&(t.hands[i].length||t.piles[i].length)&&!t.rang.includes(i)&&p.fruit.some(Boolean))p.options.push(option('bell','종 치기'));
  if(i===s.turn)p.options.push(option('flip','내 카드 뒤집기'));
  return result(s,p);
}
function halliMove(s,i,k){
  const t=s.table,n=s.players.length;
  if(k==='flip'){t.piles[i].push(t.hands[i].shift());t.rang=[];s.turn=(i+1)%n;}
  else{
    const total=fruit.map((_,f)=>t.piles.reduce((sum,r)=>sum+(r.at(-1)?.f===f?r.at(-1).n:0),0));
    if(total.includes(5)){
      t.hands[i].push(...shuffle(t.piles.flat()));t.piles=s.players.map(()=>[]);s.turn=i;t.rang=[];
      t.message=s.players[i].name+' 님이 종을 쳐서 바닥 카드를 가져갔어요.';
    }else{
      t.rang.push(i);
      for(const j of seats(n))if(j!==i&&(t.piles[j].length||t.hands[j].length)&&t.hands[i].length)t.hands[j].push(t.hands[i].shift());
      t.message=s.players[i].name+' 님의 오답 · 다른 사람에게 카드 한 장씩 지급';
    }
  }
  const live=seats(n).filter(j=>t.hands[j].length);
  if(live.length<=1){
    const points=t.piles.map((r,j)=>r.length+t.hands[j].length);
    return finish(s,live.length?live:seats(n).filter(j=>points[j]===Math.max(...points)));
  }
  while(!t.hands[s.turn].length)s.turn=(s.turn+1)%n;
}
export const halli=[halliStart,halliView,halliMove];

const cardNames=['뱅!','빗나감!','맥주','역마차','소총'];
const roles=['보안관','무법자','무법자','배신자','부관','무법자','부관'];
const jobs=[
  ['정찰꾼',3,'기본 사거리와 소총 사거리가 1 늘어납니다.'],
  ['총포상',4,'시작할 때 소총을 장착합니다.'],
  ['전령',3,'차례가 시작될 때 카드 세 장을 뽑습니다.'],
  ['의사',4,'맥주로 생명을 최대 2 회복합니다.'],
  ['상인',4,'차례를 마칠 때 카드 한 장을 더 들고 있을 수 있습니다.'],
  ['현상금 사냥꾼',4,'상대를 탈락시키면 카드 한 장을 뽑습니다.'],
  ['결투사',3,'한 차례에 뱅!을 두 번까지 낼 수 있습니다.'],
  ['금광 탐사꾼',3,'첫 손패로 기본보다 두 장 더 받습니다.'],
  ['도박사',3,'역마차를 내면 카드 세 장을 뽑습니다.'],
  ['목장주',5,'생명이 2 이하일 때 차례를 시작하면 카드 한 장을 추가로 뽑습니다.'],
  ['대장장이',4,'빗나감!으로 공격을 피하면 카드 한 장을 뽑습니다.'],
  ['주점 주인',4,'두 사람만 남아도 맥주로 회복할 수 있습니다.']
];
const jobOf=(t,i)=>t.jobs?.[i];
const range=(t,i)=>(t.rifles[i]?2:1)+(jobOf(t,i)===0?1:0);
const drawTurn=(t,i)=>draw(t,i,jobOf(t,i)===2||jobOf(t,i)===9&&t.hp[i]<=2?3:2);
function draw(t,i,amount){
  for(let n=0;n<amount;n++){
    if(!t.stock.length)t.stock=shuffle(t.discard.splice(0));
    if(t.stock.length)t.hands[i].push(t.stock.pop());
  }
}
function bangStart(s){
  s.phase='play';
  const role=shuffle(roles.slice(0,s.players.length));
  const dealt=shuffle(seats(jobs.length)).slice(0,role.length);
  const hp=role.map((r,i)=>jobs[dealt[i]][1]+(r==='보안관'?1:0));
  s.turn=role.indexOf('보안관');
  const t=s.table={roles:role,hp,max:[...hp],stock:shuffle([32,21,10,6,5].flatMap((n,j)=>Array(n).fill(j))),discard:[],hands:role.map(()=>[]),rifles:role.map(()=>false),shot:false,attacker:null,message:''};
  t.jobs=dealt;
  const armorer=t.jobs.indexOf(1);
  if(armorer>=0){t.rifles[armorer]=true;t.stock.splice(t.stock.indexOf(4),1);}
  hp.forEach((n,i)=>draw(t,i,n+(jobOf(t,i)===7?2:0)));drawTurn(t,s.turn);
}
function bangView(s,i){
  const t=s.table,p=panel(t.attacker===null?'서부의 결투':'공격을 피할까요?',[t.message].filter(Boolean));
  const alive=seats(s.players.length).filter(j=>t.hp[j]>0);
  p.west={
    stock:t.stock.length,discard:t.discard.at(-1)??null,
    hand:i>=0?t.hands[i]:[],
    seats:s.players.map((player,j)=>({
      name:player.name,hp:t.hp[j],max:t.max[j],cards:t.hands[j].length,rifle:t.rifles[j],
      range:range(t,j),job:jobOf(t,j)===undefined?null:{id:jobOf(t,j),name:jobs[jobOf(t,j)][0],life:jobs[jobOf(t,j)][1],ability:jobs[jobOf(t,j)][2]},
      role:i===j||t.roles[j]==='보안관'||!t.hp[j]||s.phase==='end'?t.roles[j]:null
    }))
  };
  if(s.turn!==i)return result(s,p);
  const hand=t.hands[i];
  if(t.attacker!==null){
    if(hand.includes(1))p.options.push(option('miss','빗나감! 내기'));
    p.options.push(option('hit','피해 1 받기'));
  }else{
    if(Number(t.shot)<(jobOf(t,i)===6?2:1)&&hand.includes(0))for(const j of alive){
      const d=Math.abs(alive.indexOf(i)-alive.indexOf(j));
      if(j!==i&&Math.min(d,alive.length-d)<=range(t,i))p.options.push(option('shoot:'+j,s.players[j].name+'에게 뱅!'));
    }
    if(hand.includes(2)&&t.hp[i]<t.max[i]&&(alive.length>2||jobOf(t,i)===11))p.options.push(option('beer','맥주 · 생명 회복'));
    if(hand.includes(3))p.options.push(option('coach','역마차 · 두 장 뽑기'));
    if(hand.includes(4)&&!t.rifles[i])p.options.push(option('rifle','소총 장착 · 거리 2'));
    if(hand.length<=t.hp[i]+(jobOf(t,i)===4?1:0))p.options.push(option('end','차례 마치기'));
    else for(const id of new Set(hand))p.options.push(option('discard:'+id,cardNames[id]+' 버리기'));
  }
  return result(s,p);
}
function bangMove(s,i,k){
  const t=s.table,hand=t.hands[i];
  function use(id){t.discard.push(hand.splice(hand.indexOf(id),1)[0]);}
  if(k==='end'){
    do{s.turn=(s.turn+1)%s.players.length;}while(!t.hp[s.turn]);
    drawTurn(t,s.turn);t.shot=0;return;
  }
  if(k.startsWith('shoot:')){
    use(0);t.shot=Number(t.shot)+1;t.attacker=i;s.turn=Number(k.split(':')[1]);
    t.message=s.players[i].name+' → '+s.players[s.turn].name+' · 뱅!';return;
  }
  if(k==='hit'||k==='miss'){
    const attacker=t.attacker;s.turn=attacker;t.attacker=null;
    if(k==='miss'){use(1);if(jobOf(t,i)===10)draw(t,i,1);return;}
    if(--t.hp[i])return;
    t.discard.push(...hand.splice(0));if(t.rifles[i]){t.discard.push(4);t.rifles[i]=false;}
    const live=seats(t.roles.length).filter(j=>t.hp[j]>0);
    if(t.roles[i]==='보안관'){
      const renegade=live.length===1&&t.roles[live[0]]==='배신자';
      return finish(s,renegade?live:seats(t.roles.length).filter(j=>t.roles[j]==='무법자'));
    }
    if(live.every(j=>['보안관','부관'].includes(t.roles[j])))return finish(s,seats(t.roles.length).filter(j=>['보안관','부관'].includes(t.roles[j])));
    if(jobOf(t,attacker)===5)draw(t,attacker,1);
    if(t.roles[i]==='무법자')draw(t,attacker,3);
    if(t.roles[i]==='부관'&&t.roles[attacker]==='보안관'){
      t.discard.push(...t.hands[attacker].splice(0));if(t.rifles[attacker]){t.rifles[attacker]=false;t.discard.push(4);}
    }
  }else if(k==='beer'){use(2);t.hp[i]=Math.min(t.max[i],t.hp[i]+(jobOf(t,i)===3?2:1));}
  else if(k==='coach'){use(3);draw(t,i,jobOf(t,i)===8?3:2);}
  else if(k==='rifle'){hand.splice(hand.indexOf(4),1);t.rifles[i]=true;}
  else use(Number(k.split(':')[1]));
}
export const bang=[bangStart,bangView,bangMove];

