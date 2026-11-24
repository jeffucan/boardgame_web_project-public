import {seats,shuffle,first,option,panel,finish,name,result,announce} from './table-utils.js';
const roles=['공작','암살자','사령관','외교관','귀부인'];
const claim={tax:'공작',assassinate:'암살자',steal:'사령관',exchange:'외교관'};
const actions={income:'소득',aid:'해외 원조',coup:'쿠데타',tax:'세금',assassinate:'암살',steal:'갈취',exchange:'교환'};
const live=(t,i)=>t.hands[i].length>0;
export function startCoup(s){
  const n=s.players.length,deck=shuffle(roles.flatMap(r=>[r,r,r]));
  s.phase='play';s.turn=s.practice?0:first(n);
  s.table={deck,hands:seats(n).map(()=>deck.splice(0,2)),lost:seats(n).map(()=>[]),cash:Array(n).fill(2),stage:'행동 선택',actor:s.turn,history:[]};
  if(n===2)s.table.cash[s.turn]=1;
}
function next(s){
  const t=s.table;t.stage='행동 선택';
  do{t.actor=(t.actor+1)%s.players.length;}while(!live(t,t.actor));
  s.turn=t.actor;delete t.block;delete t.job;delete t.extra;t.queue=[];
}
function lose(s,who,after){
  const t=s.table;
  if(!live(t,who))return next(s);
  t.stage='영향력 상실';s.turn=who;t.after=after;
}
function apply(s){
  const t=s.table,{type,target}=t.job,i=t.actor;
  if(type==='aid')t.cash[i]+=2;
  if(type==='tax')t.cash[i]+=3;
  if(type==='steal'){const coins=Math.min(t.cash[target],2);t.cash[target]-=coins;t.cash[i]+=coins;}
  if(type==='coup'||type==='assassinate')return lose(s,target,'next');
  if(type==='exchange'){t.extra=t.deck.splice(0,2);t.stage='교환할 카드 선택';s.turn=i;return;}
  next(s);
}
function window(s,stage,eligible,onEmpty){
  const t=s.table,n=s.players.length;
  t.queue=seats(n).map(k=>(t.actor+k+1)%n).filter(j=>live(t,j)&&eligible(j));
  if(!t.queue.length)return onEmpty(s);
  t.stage=stage;s.turn=t.queue[0];
}
function blockWindow(s){
  const t=s.table,{type,target}=t.job;
  if(type==='aid'||type==='assassinate'||type==='steal'){
    return window(s,'저지 선택',j=>j!==t.actor&&(type==='aid'||j===target),apply);
  }
  apply(s);
}
function advanceWindow(s){
  const t=s.table;t.queue.shift();
  if(t.queue.length){s.turn=t.queue[0];return;}
  if(t.stage==='도전 선택')return blockWindow(s);
  if(t.stage==='저지 선택')return apply(s);
  next(s);
}
function challenge(s,challenger){
  const t=s.table,block=t.stage==='저지에 도전',who=block?t.block.who:t.actor;
  const role=block?t.block.role:claim[t.job.type],slot=t.hands[who].indexOf(role);
  announce(t,slot<0?'도전 성공':'도전 실패',name(s,challenger)+' → '+name(s,who)+'의 '+role+' 주장',
    [slot<0?'주장을 입증하지 못했어요.':role+' 카드를 공개해 주장을 입증했어요.',name(s,slot<0?who:challenger)+' 님이 영향력 1장을 잃습니다.']);
  t.history.push(name(s,challenger)+' 도전 · '+name(s,who)+'의 '+role+' 주장 '+(slot>=0?'입증':'실패'));
  if(slot<0)return lose(s,who,block?'apply':'next');
  t.deck=shuffle([...t.deck,role]);t.hands[who][slot]=t.deck.pop();
  lose(s,challenger,block?'next':'block');
}
export function coupPanel(s,i){
  const t=s.table,n=s.players.length,p=panel(t.stage,['내 영향력 · '+(t.hands[i].join(' / ')||'탈락')]);
  if(t.job){
    const j=t.job;
    p.notes.push(name(s,t.actor)+' 님의 '+actions[j.type]+(Number.isInteger(j.target)?' → '+name(s,j.target):'')+(claim[j.type]?' · '+claim[j.type]+' 주장':''));
    if(t.block)p.notes.push(name(s,t.block.who)+' 님이 '+t.block.role+' 역할로 저지했습니다.');
  }
  t.cash.forEach((v,j)=>p.zones.push([name(s,j),v+'코인 · 영향력 '+t.hands[j].length+'장','공개 카드 · '+(t.lost[j].join(' / ')||'없음')]));
  p.hand=[...t.hands[i]];p.journal=t.history.slice(-12);
  p.influence=t.hands.map((hand,j)=>({coins:t.cash[j],count:hand.length,lost:t.lost[j]}));
  if(s.phase==='end'||i!==s.turn)return result(s,p);
  const add=(key,label)=>p.options.push(option(key,label));
  if(t.stage==='행동 선택'){
    for(const [type,label] of Object.entries(actions)){
      if(t.cash[i]>=10&&type!=='coup'||type==='coup'&&t.cash[i]<7||type==='assassinate'&&t.cash[i]<3)continue;
      const title=label+(claim[type]?' · '+claim[type]:'');
      if(['coup','assassinate','steal'].includes(type)){for(const j of seats(n))if(i!==j&&live(t,j))add(type+'-'+j,title+' → '+name(s,j));}
      else add(type,title);
    }
  }else if(t.stage==='영향력 상실')t.hands[i].forEach((r,k)=>add(k,r+' 공개'));
  else if(t.stage==='교환할 카드 선택'){
    const pool=[...t.hands[i],...t.extra];p.notes.push('교환 후보 · '+pool.join(' / '));
    for(let j=0;j<pool.length;j++){
      if(t.hands[i].length===1)add(j,pool[j]+' 유지');
      else for(let k=j+1;k<pool.length;k++)add(j+'-'+k,pool[j]+' / '+pool[k]+' 유지');
    }
  }else{
    add('pass','통과');
    if(t.stage==='저지 선택'){
      const options=t.job.type==='aid'?['공작']:t.job.type==='assassinate'?['귀부인']:['외교관','사령관'];
      for(const r of options)add(r,r+' 주장 · 저지');
    }else add('challenge','도전');
  }
  return p;
}
export function coupMove(s,i,key){
  const t=s.table;
  if(t.stage==='행동 선택'){
    const [type,target]=key.split('-');t.job={type,target:Number(target)};delete t.block;
    t.history.push(name(s,i)+' · '+actions[type]+(target===undefined?'':' → '+name(s,Number(target))));
    if(claim[type])announce(t,claim[type]+' 주장',name(s,i)+' 님이 '+actions[type]+' 행동을 선택했어요.',
      target===undefined?[]:['대상 · '+name(s,Number(target))]);
    if(type==='income'){t.cash[i]++;return next(s);}
    if(type==='coup'){t.cash[i]-=7;return apply(s);}
    if(type==='assassinate')t.cash[i]-=3;
    if(claim[type])return window(s,'도전 선택',j=>j!==i,blockWindow);
    return blockWindow(s);
  }
  if(t.stage==='교환할 카드 선택'){
    const keep=key.split('-').map(Number),pool=[...t.hands[i],...t.extra];
    t.hands[i]=pool.filter((_,j)=>keep.includes(j));t.deck=shuffle([...t.deck,...pool.filter((_,j)=>!keep.includes(j))]);return next(s);
  }
  if(t.stage==='영향력 상실'){
    const [role]=t.hands[i].splice(Number(key),1);t.lost[i].push(role);
    t.history.push(name(s,i)+' · '+role+' 공개');
    announce(t,'영향력 공개',name(s,i)+' 님이 '+role+' 카드를 공개했어요.',[t.hands[i].length?'남은 영향력 '+t.hands[i].length+'장':'남은 영향력이 없어 탈락했습니다.']);
    const alive=seats(t.hands.length).filter(j=>live(t,j));
    if(alive.length===1)return finish(s,alive);
    if(!live(t,i))t.cash[i]=0;
    if(t.after==='block')return blockWindow(s);
    if(t.after==='apply')return apply(s);
    return next(s);
  }
  if(key==='pass')return advanceWindow(s);
  if(key==='challenge')return challenge(s,i);
  t.block={who:i,role:key};t.history.push(name(s,i)+' · '+key+' 저지');
  announce(t,'행동 저지',name(s,i)+' 님이 '+key+' 역할을 주장했어요.',[name(s,t.actor)+' 님의 '+actions[t.job.type]+' 저지']);
  window(s,'저지에 도전',j=>j!==i,next);
}
