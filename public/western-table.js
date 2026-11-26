const roleArt={'보안관':7,'무법자':8,'배신자':9,'부관':10};
const jobArt=id=>id<7?id:id+4;
const names=['뱅!','빗나감!','맥주','역마차','소총','볼캐닉','레밍턴','레브 카라빈','윈체스터','야생마','망원경','감옥','다이너마이트','통','캣 벌로우','결투','개틀링','잡화점','인디언!','공황!','술집','웰스 파고'];
const effects=['공격','회피','생명 회복','두 장 뽑기','사거리 2','사거리 1 · 연사','사거리 3','사거리 4','사거리 5','상대가 보는 거리 +1','내가 보는 거리 −1','차례 방해','다음 차례에 폭발','확률로 회피','장비 또는 손패 제거','뱅!으로 응수','전원에게 사격','공개 카드 선택','뱅!으로 방어','근거리 손패 강탈','모두 생명 +1','세 장 뽑기'];
const actions=['shoot:','miss','beer','coach','rifle','equip:5','equip:6','equip:7','equip:8','equip:9','equip:10','jail:','dynamite:','equip:13','remove:','duel:','play:16','play:17','play:18','steal:','play:20','play:21'];
const symbols=['✹','↝','♨','♞','➶','✷','➵','➵','➵','♞','◉','▥','✹','◉','✂','⚔','✷','▤','❯','✦','♨','➳'];
let lastMatch,lastCue=0;
let playback=[];
let playing=false;

function animateDeal(from,to,count){
  const start=from.getBoundingClientRect(),end=to.getBoundingClientRect();
  for(let i=0;i<count;i++){
    const card=from.cloneNode(true);card.classList.add('west-flying');
    card.style.left=start.left+'px';card.style.top=start.top+'px';card.style.width=start.width+'px';
    document.body.append(card);
    card.animate([
      {transform:'translate(0,0) rotate(-10deg)'},
      {transform:'translate('+(end.left+Math.min(end.width/2,i*23)-start.left)+'px,'+(end.top-start.top)+'px) rotate(8deg) scale(.8)',opacity:.15}
    ],{duration:540,delay:i*120,easing:'ease-in-out',fill:'both'}).finished.then(()=>card.remove(),()=>card.remove());
  }
}

export function westernTable(room,brief,board,{el,button,act}){
  const {west,options,notes,title}=room.panel;
  const choose=key=>act('choose',{choice:key});
  const table=el('section',undefined,'dev-table western-table');
  const felt=el('div',undefined,'western-felt');
  const center=el('div',undefined,'western-center');
  function face(id){
    const card=el('span',undefined,'west-card-face');
    const art=id<5?el('img'):el('b',symbols[id],'west-symbol');
    if(id<5){art.src='/west-'+id+'.webp';art.alt='';}
    card.append(art,el('strong',names[id]),el('small',effects[id]));
    return card;
  }
  function describes(event){
    const from=west.seats[event.i]?.name??'';
    const to=west.seats[event.target]?.name;
    if(event.kind==='result')return [from,event.message];
    return [to?from+' → '+to:from,event.message||(event.value===1?'빗나감! · 회피':names[event.value])];
  }
  function playQueue(){
    if(playing||!playback.length)return;
    playing=true;
    const next=playback.shift();
    const layer=el('aside',undefined,'west-play-toast');
    const copy=el('div');copy.append(el('strong',next.line[0]),el('span',next.line[1]));
    layer.classList.toggle('west-impact',next.event.kind==='result');
    layer.classList.toggle('west-defense',next.event.value===1||next.event.value===13);
    layer.classList.toggle('west-duel',next.event.value===15);
    layer.classList.toggle('west-supply',[3,17,21].includes(next.event.value));
    layer.setAttribute('aria-hidden','true');
    layer.append(face(next.event.value),copy);document.body.append(layer);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const direction=next.event.value===15?-9:next.event.value===1?8:0;
      const impact=next.event.kind==='result';
      layer.animate([
        {opacity:0,transform:'translate(-50%, 18px) rotate('+direction+'deg) scale(.82)'},
        {opacity:1,transform:'translate(-50%, 0) rotate(0) scale('+(impact?1.08:1.03)+')',offset:.68},
        {opacity:1,transform:'translate(-50%, 0) scale(1)'}
      ],{duration:300});
    }
    setTimeout(()=>{layer.remove();playing=false;if(document.querySelector('.western-felt'))playQueue();else playback=[];},850);
  }
  function portrait(id,kind){
    const art=el('img',undefined,kind);art.src='/bang-person-'+id+'.webp';art.alt='';return art;
  }
  function pile(label,content){
    const wrap=el('div',undefined,'west-pile');wrap.append(content,el('small',label));return wrap;
  }
  const draw=el('div','✦','west-back');
  center.append(pile('뽑는 더미 · '+west.stock+'장',draw),
    pile('버린 카드',west.discard===null?el('div','—','west-empty'):face(west.discard)));
  felt.append(center);
  const order=west.seats.map((_,i)=>i);
  if(room.me>=0)order.push(...order.splice(0,room.me));
  order.forEach((i,position)=>{
    const player=west.seats[i];
    const seat=el('article',undefined,'west-seat');
    const angle=Math.PI/2+position*2*Math.PI/order.length;
    seat.style.setProperty('--x',(50+36*Math.cos(angle))+'%');
    seat.style.setProperty('--y',(50+36*Math.sin(angle))+'%');
    seat.classList.toggle('active',room.turn===i);
    seat.classList.toggle('out',player.hp===0);
    seat.classList.toggle('west-target',west.battle?.target===i);
    const health=el('span','●'.repeat(player.hp)+'○'.repeat(player.max-player.hp),'west-life');
    health.setAttribute('aria-label','생명 '+player.hp+' / '+player.max);
    const tokens=el('div',undefined,'west-tokens');
    if(player.job)tokens.append(portrait(jobArt(player.job.id),'west-token'));
    if(player.role)tokens.append(portrait(roleArt[player.role],'west-token role-token'));
    if(tokens.childElementCount)seat.append(tokens);
    seat.append(el('strong',player.name+(room.me===i?' · 나':'')),
      el('small',[player.job?.name,player.role??'역할 비공개'].filter(Boolean).join(' · ')),health,
      el('small','손패 '+player.cards+'장'));
    const weapon=el('small',(names[player.weapon]??'기본')+' · 거리 '+player.range,'west-weapon');
    if(player.weapon===4){
      const art=el('img');art.src='/west-4.webp';art.alt='';weapon.prepend(art);
    }
    seat.append(weapon);
    if(player.gear.length)seat.append(el('small',player.gear.map(id=>names[id]).join(' · '),'west-equipped'));
    felt.append(seat);
  });
  brief.append(el('h2',title));
  for(const note of notes)brief.append(el('p',note));
  const status=el('div',undefined,'west-battle-status');
  status.setAttribute('role','status');
  if(west.battle){
    const {source,target,card}=west.battle;
    status.append(el('strong',west.seats[source].name+' → '+west.seats[target].name),
      el('span',names[card]+' · '+(room.me===target?'내가 응답할 차례':'응답 기다리는 중')));
  }else if(room.phase==='play'&&west.market.length){
    status.append(el('strong','잡화점'),el('span',west.seats[room.turn].name+' 님이 카드를 고르는 중'));
  }
  if(west.latest){
    const [from,line]=describes(west.latest);
    status.append(el('small',from+' · '+line));
  }
  if(status.childElementCount)table.append(status);
  table.append(felt);
  if(west.market.length){
    const market=el('div',undefined,'west-market');
    west.market.forEach((id,slot)=>{
      const o=options.find(o=>o.key==='buy:'+slot);
      const item=button('',()=>choose(o.key),'west-hand-card');
      item.disabled ||= !o;item.append(face(id));market.append(item);
    });
    table.append(market);
  }
  const mine=west.seats[room.me];
  if(mine?.job||mine?.role){
    const identity=el('div',undefined,'west-identity');
    if(mine.role){
      const role=el('div');role.append(portrait(roleArt[mine.role],'west-token role-token'),el('strong',mine.role));
      identity.append(role);
    }
    if(mine.job){
      const skill=el('div'),copy=el('span');copy.append(el('strong',mine.job.name),el('small','기본 생명 '+mine.job.life+' · '+mine.job.ability));
      skill.append(portrait(jobArt(mine.job.id),'west-token'),copy);identity.append(skill);
    }
    table.append(identity);
  }
  if(west.seats.some(player=>player.job)){
    const guide=el('details',undefined,'west-job-guide');
    guide.append(el('summary','테이블의 직업 능력'));
    for(const player of west.seats)if(player.job){
      const item=el('p');item.append(el('strong',player.name+' · '+player.job.name),el('span','기본 생명 '+player.job.life+' · '+player.job.ability));guide.append(item);
    }
    table.append(guide);
  }
  const hand=el('section',undefined,'western-hand-zone');
  const cards=el('div',undefined,'west-hand');
  const available=el('div',undefined,'dev-actions west-choices');
  if(room.me>=0){
    hand.append(el('h3','내 손패 · '+west.hand.length+'장'));
    west.hand.forEach(id=>{
      const matches=options.filter(o=>o.key.startsWith(actions[id])||o.key==='respond:'+id||id===2&&o.key==='last-beer'||o.key==='discard:'+id);
      const card=button('',()=>{
        for(const item of cards.children)item.setAttribute('aria-pressed',String(item===card));
        available.replaceChildren(...matches.map(o=>button(o.label,()=>choose(o.key))));
      },'west-hand-card');
      card.disabled ||= !matches.length;
      card.setAttribute('aria-pressed','false');card.append(face(id));cards.append(card);
    });
    hand.append(cards,available);table.append(hand);
  }
  const footer=el('div',undefined,'dev-actions');
  for(const o of options.filter(o=>['end','hit','barrel'].includes(o.key)))footer.append(button(o.label,()=>choose(o.key)));
  if(room.phase==='end'&&room.me===0)footer.append(button(room.practice?'다시 연습하기':'대기방으로',()=>act('reset')));
  table.append(footer);board.append(table);
  const cues=west.cues??[];
  const fresh=lastMatch===room.matchId?cues.filter(event=>event.id>lastCue):cues.filter(event=>event.i===room.me&&event.kind==='draw');
  if(lastMatch!==room.matchId)playback=[];
  lastMatch=room.matchId;lastCue=cues.at(-1)?.id??0;
  if(fresh.length)requestAnimationFrame(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draws=fresh.filter(event=>event.i===room.me&&event.kind==='draw').reduce((sum,event)=>sum+event.value,0);
    if(draws&&cards.isConnected&&!reduced){
      cards.style.opacity='.25';
      animateDeal(draw,cards,draws);
      cards.animate([{opacity:.25},{opacity:1}],{delay:420+draws*120,duration:190,fill:'forwards'});
    }
    playback.push(...fresh.filter(event=>event.kind!=='draw').map(event=>({event,line:describes(event)})));
    playQueue();
  });
}
