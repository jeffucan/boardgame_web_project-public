import {randomInt} from './random.js';
import {seats,shuffle,panel,option,finish,result,die} from './table-utils.js';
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

const cardNames=['뱅!','빗나감!','맥주','역마차','소총','볼캐닉','레밍턴','레브 카라빈','윈체스터','야생마','망원경','감옥','다이너마이트','통','캣 벌로우','결투','개틀링','잡화점','인디언!','공황!','술집','웰스 파고'];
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
  ['주점 주인',4,'두 사람만 남아도 맥주로 회복할 수 있습니다.'],
  ['요리사',3,'뱅!을 내지 않고 차례를 마치면 생명 1을 회복합니다.'],
  ['목수',4,'다이너마이트 피해를 1 줄입니다.'],
  ['차장',3,'역마차를 내면 생명도 1 회복합니다.'],
  ['은행원',4,'자기 차례에 처음으로 장비를 놓으면 카드 1장을 뽑습니다.']
];
const jobOf=(t,i)=>t.jobs?.[i];
const weapon=(t,i)=>t.weapons?.[i]??(t.rifles[i]?4:null);
const reach={4:2,5:1,6:3,7:4,8:5};
const range=(t,i)=>(reach[weapon(t,i)]??1)+(jobOf(t,i)===0?1:0);
function cue(t,i,kind,value,target=null,message=''){
  t.cues??=[];t.cues.push({id:(t.cues.at(-1)?.id??0)+1,i,kind,value,target,message});
  if(t.cues.length>24)t.cues.shift();
}
function gear(t,i){
  t.gear??=t.hands.map(()=>[]);
  return t.gear[i];
}
const drawTurn=(t,i)=>draw(t,i,jobOf(t,i)===2||jobOf(t,i)===9&&t.hp[i]<=2?3:2);
function draw(t,i,amount){
  const before=t.hands[i].length;
  for(let n=0;n<amount;n++){
    if(!t.stock.length)t.stock=shuffle(t.discard.splice(0));
    if(t.stock.length)t.hands[i].push(t.stock.pop());
  }
  if(t.hands[i].length>before)cue(t,i,'draw',t.hands[i].length-before);
}
function bangStart(s){
  s.phase='play';
  const role=shuffle(roles.slice(0,s.players.length));
  const dealt=shuffle(seats(jobs.length)).slice(0,role.length);
  const hp=role.map((r,i)=>jobs[dealt[i]][1]+(r==='보안관'?1:0));
  s.turn=role.indexOf('보안관');
  const t=s.table={roles:role,hp,max:[...hp],stock:shuffle([25,15,7,4,3,2,2,1,1,2,2,2,1,2,3,2,1,2,1,3,1,2].flatMap((n,j)=>Array(n).fill(j))),discard:[],hands:role.map(()=>[]),rifles:role.map(()=>false),shot:false,attacker:null,message:''};
  t.jobs=dealt;
  const armorer=t.jobs.indexOf(1);
  if(armorer>=0){t.rifles[armorer]=true;t.stock.splice(t.stock.indexOf(4),1);}
  hp.forEach((n,i)=>draw(t,i,n+(jobOf(t,i)===7?2:0)));drawTurn(t,s.turn);
}
function distance(t,alive,i,j){
  const d=Math.abs(alive.indexOf(i)-alive.indexOf(j));
  return Math.max(1,Math.min(d,alive.length-d)+(t.gear?.[j]?.includes(9)?1:0)-(t.gear?.[i]?.includes(10)?1:0));
}
function combatChoices(t,i,p){
  const response=t.battle?.card===15||t.battle?.card===18?0:1;
  if(t.hands[i].includes(response))p.options.push(option('respond:'+response,response===0?'뱅!으로 응수':'빗나감! 내기'));
  if(response===1&&t.gear?.[i]?.includes(13)&&!t.battle?.coverTried)p.options.push(option('barrel','통 뒤로 숨기'));
  if(t.hp[i]===1&&t.hp.filter(Boolean).length>2&&t.hands[i].includes(2)){
    p.options.push(option('last-beer','맥주로 탈락 피하기'));
  }
  p.options.push(option('hit','피해 1 받기'));
}
function bangView(s,i){
  const t=s.table,p=panel(t.market?'잡화점':t.battle?.card===15?'결투':t.attacker===null?'서부의 테이블':'공격에 응답하세요');
  const alive=seats(s.players.length).filter(j=>t.hp[j]>0);
  p.west={
    stock:t.stock.length,discard:t.discard.at(-1)??null,
    hand:i>=0?t.hands[i]:[],cues:t.cues??[],
    battle:s.phase==='play'&&t.battle&&{source:t.attacker,target:s.turn,card:t.battle.card},
    market:t.market?.cards??[],
    latest:t.cues?.findLast(event=>event.kind!=='draw'),
    seats:s.players.map((player,j)=>({
      name:player.name,hp:t.hp[j],max:t.max[j],cards:t.hands[j].length,rifle:t.rifles[j],
      weapon:weapon(t,j),gear:t.gear?.[j]??[],range:range(t,j),job:jobOf(t,j)===undefined?null:{id:jobOf(t,j),name:jobs[jobOf(t,j)][0],life:jobs[jobOf(t,j)][1],ability:jobs[jobOf(t,j)][2]},
      role:i===j||t.roles[j]==='보안관'||!t.hp[j]||s.phase==='end'?t.roles[j]:null
    }))
  };
  if(s.turn!==i)return result(s,p);
  const hand=t.hands[i];
  if(t.market){
    t.market.cards.forEach((id,slot)=>p.options.push(option('buy:'+slot,cardNames[id]+' 가져가기')));
  }else if(t.attacker!==null){
    combatChoices(t,i,p);
  }else{
    if(Number(t.shot)<(weapon(t,i)===5?Infinity:jobOf(t,i)===6?2:1)&&hand.includes(0))for(const j of alive){
      if(j!==i&&distance(t,alive,i,j)<=range(t,i))p.options.push(option('shoot:'+j,s.players[j].name+'에게 뱅!'));
    }
    for(const [id,action] of [[14,'remove'],[15,'duel'],[19,'steal']])if(hand.includes(id)){
      for(const j of alive){
        if(j===i||id===14&&(!t.hands[j].length&&weapon(t,j)===null&&!t.gear?.[j]?.length)||id===19&&(!t.hands[j].length||distance(t,alive,i,j)>1))continue;
        p.options.push(option(action+':'+j,s.players[j].name+' · '+cardNames[id]));
      }
    }
    for(const id of [16,17,18,20,21])if(hand.includes(id))p.options.push(option('play:'+id,cardNames[id]+' 내기'));
    if(hand.includes(2)&&t.hp[i]<t.max[i]&&(alive.length>2||jobOf(t,i)===11))p.options.push(option('beer','맥주 · 생명 회복'));
    if(hand.includes(3))p.options.push(option('coach','역마차 · 두 장 뽑기'));
    if(hand.includes(4)&&weapon(t,i)!==4)p.options.push(option('rifle','소총 장착 · 거리 2'));
    for(const id of [5,6,7,8,9,10,13]){
      if(hand.includes(id)&&weapon(t,i)!==id&&!t.gear?.[i]?.includes(id))p.options.push(option('equip:'+id,cardNames[id]+' 내기'));
    }
    if(hand.includes(12))for(const target of alive){
      if(target!==i&&!t.gear?.[target]?.includes(12))
        p.options.push(option('dynamite:'+target,s.players[target].name+' 앞에 다이너마이트 놓기'));
    }
    if(hand.includes(11))for(const target of alive){
      if(target!==i&&t.roles[target]!=='보안관'&&!t.gear?.[target]?.includes(11))
        p.options.push(option('jail:'+target,s.players[target].name+' 감옥에 보내기'));
    }
    if(hand.length<=t.hp[i]+(jobOf(t,i)===4?1:0))p.options.push(option('end','차례 마치기'));
    else for(const id of new Set(hand))p.options.push(option('discard:'+id,cardNames[id]+' 버리기'));
  }
  return result(s,p);
}
function dropGear(t,i){
  const armed=weapon(t,i);
  if(armed!==null)t.discard.push(armed);
  t.rifles[i]=false;
  if(t.weapons)t.weapons[i]=null;
  t.discard.push(...gear(t,i).splice(0));
}
function nextResponder(s){
  const t=s.table,b=t.battle;
  if(b?.queue.length){s.turn=b.queue.shift();b.coverTried=false;return;}
  s.turn=b?.owner??t.attacker;t.attacker=null;t.battle=null;
}
function takeDamage(s,i,attacker){
  const t=s.table;
  if(--t.hp[i])return;
  t.discard.push(...t.hands[i].splice(0));dropGear(t,i);
  const live=seats(t.roles.length).filter(j=>t.hp[j]>0);
  if(t.roles[i]==='보안관'){
    const renegade=live.length===1&&t.roles[live[0]]==='배신자';
    return finish(s,renegade?live:seats(t.roles.length).filter(j=>t.roles[j]==='무법자'));
  }
  if(live.every(j=>['보안관','부관'].includes(t.roles[j])))return finish(s,seats(t.roles.length).filter(j=>['보안관','부관'].includes(t.roles[j])));
  if(jobOf(t,attacker)===5)draw(t,attacker,1);
  if(t.roles[i]==='무법자')draw(t,attacker,3);
  if(t.roles[i]==='부관'&&t.roles[attacker]==='보안관'){
    t.discard.push(...t.hands[attacker].splice(0));dropGear(t,attacker);
  }
}
function bangMove(s,i,k){
  const t=s.table,hand=t.hands[i],[action,parameter]=k.split(':'),n=Number(parameter);
  const otherSeats=()=>seats(t.hp.length).map(j=>(j+i+1)%t.hp.length).filter(j=>j!==i&&t.hp[j]);
  function remove(id,target,message){hand.splice(hand.indexOf(id),1);cue(t,i,'play',id,target,message);}
  function use(id,target,message){remove(id,target,message);t.discard.push(id);}
  function combat(card,targets){
    const [target,...queue]=targets;
    use(card,target);t.attacker=i;t.battle={card,owner:i,queue,coverTried:false};s.turn=target;
  }
  if(action==='buy'){
    const id=t.market.cards.splice(n,1)[0];hand.push(id);cue(t,i,'play',id,null,'잡화점에서 가져감');
    if(t.market.queue.length&&t.market.cards.length)s.turn=t.market.queue.shift();
    else{s.turn=t.market.owner;t.discard.push(...t.market.cards);t.market=null;}
    return;
  }
  if(action==='duel')return combat(15,[n]);
  if(action==='remove'||action==='steal'){
    use(action==='remove'?14:19,n);
    const slots=gear(t,n);
    let card;
    if(action==='remove'&&slots.length)card=slots.pop();
    else if(t.hands[n].length)card=t.hands[n].splice(randomInt(t.hands[n].length),1)[0];
    else{card=weapon(t,n);if(t.weapons)t.weapons[n]=null;t.rifles[n]=false;}
    if(action==='steal'){hand.push(card);cue(t,i,'draw',1);}
    else t.discard.push(card);
    return;
  }
  if(action==='play'){
    if(n===16||n===18)return combat(n,otherSeats());
    if(n===17){
      const cards=[],queue=otherSeats();use(n);
      for(let j=0;j<=queue.length;j++){
        if(!t.stock.length)t.stock=shuffle(t.discard.splice(0));
        if(t.stock.length)cards.push(t.stock.pop());
      }
      if(cards.length)t.market={owner:i,cards,queue};
      return;
    }
    use(n);
    if(n===20)t.hp=t.hp.map((hp,j)=>hp?Math.min(hp+1,t.max[j]):0);
    if(n===21)draw(t,i,3);
    return;
  }
  if(k==='end'){
    if(jobOf(t,i)===12&&!t.shot)t.hp[i]=Math.min(t.max[i],t.hp[i]+1);
    t.bankerUsed=false;
    for(;;){
      s.turn=(s.turn+1)%s.players.length;
      if(!t.hp[s.turn])continue;
      const target=s.turn,slots=gear(t,target);
      if(slots.includes(12)){
        slots.splice(slots.indexOf(12),1);t.discard.push(12);cue(t,target,'play',12);
        const damage=Math.min(t.hp[target]-1,1+Number(die()<=2)-Number(jobOf(t,target)===13));
        t.hp[target]=Math.max(1,t.hp[target]-damage);
        cue(t,target,'result',12,null,damage?'폭발 · 피해 '+damage:'폭발 · 피해 없음');
      }
      if(!slots.includes(11))break;
      slots.splice(slots.indexOf(11),1);t.discard.push(11);cue(t,target,'play',11);
      if(die()>3){cue(t,target,'result',11,null,'감옥 탈출');break;}
      cue(t,target,'result',11,null,'이번 차례 건너뜀');
    }
    drawTurn(t,s.turn);t.shot=0;return;
  }
  if(action==='shoot'){t.shot=Number(t.shot)+1;return combat(0,[n]);}
  if(action==='barrel'){
    const b=t.battle??={card:0,owner:t.attacker,queue:[],coverTried:false};
    b.coverTried=true;
    const safe=die()<=2;
    cue(t,i,'play',13,t.attacker,safe?'통으로 회피':'통 판정 실패');
    if(safe)nextResponder(s);
    return;
  }
  if(action==='last-beer'){
    cue(t,i,'result',t.battle?.card??0,t.attacker,'피해 1');
    use(2,null,'맥주 · 탈락 회피');
    t.hp[i]=Math.min(t.max[i],jobOf(t,i)===3?2:1);
    nextResponder(s);return;
  }
  if(action==='hit'||action==='respond'){
    const attacker=t.attacker,b=t.battle;
    if(action==='respond'){
      use(n,attacker,n===0?'뱅! · 응수':'빗나감! · 회피');
      if(n===1&&jobOf(t,i)===10)draw(t,i,1);
      if(b?.card===15){s.turn=attacker;t.attacker=i;return;}
    }else{
      cue(t,i,'result',b?.card??0,attacker,'피해 1');
      takeDamage(s,i,attacker);
      if(!t.hp[i])cue(t,i,'result',b?.card??0,attacker,'탈락');
    }
    nextResponder(s);
    if(s.phase==='end')s.turn=null;
  }else if(k==='beer'){use(2);t.hp[i]=Math.min(t.max[i],t.hp[i]+(jobOf(t,i)===3?2:1));}
  else if(k==='coach'){use(3);draw(t,i,jobOf(t,i)===8?3:2);if(jobOf(t,i)===14)t.hp[i]=Math.min(t.max[i],t.hp[i]+1);}
  else if(k.startsWith('discard:'))t.discard.push(hand.splice(hand.indexOf(Number(k.slice(8))),1)[0]);
  else if(k.startsWith('dynamite:')){remove(12,n);gear(t,n).push(12);}
  else if(k.startsWith('jail:')){remove(11,n);gear(t,n).push(11);}
  else{
    const id=k==='rifle'?4:Number(k.slice(6));remove(id);
    if(jobOf(t,i)===15&&!t.bankerUsed){t.bankerUsed=true;draw(t,i,1);}
    if(id>8){gear(t,i).push(id);return;}
    const previous=weapon(t,i);
    if(previous!==null)t.discard.push(previous);
    t.weapons??=t.hands.map(()=>null);
    t.weapons[i]=id;t.rifles[i]=id===4;
  }
}
export const bang=[bangStart,bangView,bangMove];

