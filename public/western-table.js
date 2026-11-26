const names=['뱅!','빗나감!','맥주','역마차','소총'];
const effects=['공격','회피','생명 회복','두 장 뽑기','사거리 2'];
const actions=['shoot:','miss','beer','coach','rifle'];

export function westernTable(room,brief,board,{el,button,act}){
  const {west,options,notes,title}=room.panel;
  const choose=key=>act('choose',{choice:key});
  const table=el('section',undefined,'dev-table western-table');
  const felt=el('div',undefined,'western-felt');
  const center=el('div',undefined,'western-center');
  function face(id){
    const card=el('span',undefined,'west-card-face');
    const art=el('img');art.src='/west-'+id+'.webp';art.alt='';
    card.append(art,el('strong',names[id]),el('small',effects[id]));
    return card;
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
    const health=el('span','●'.repeat(player.hp)+'○'.repeat(player.max-player.hp),'west-life');
    health.setAttribute('aria-label','생명 '+player.hp+' / '+player.max);
    seat.append(el('strong',player.name+(room.me===i?' · 나':'')),
      el('small',player.role??'역할 비공개'),health,
      el('small','손패 '+player.cards+'장'));
    const weapon=el('small',player.rifle?'소총 · 거리 2':'기본 · 거리 1','west-weapon');
    if(player.rifle){
      const art=el('img');art.src='/west-4.webp';art.alt='';weapon.prepend(art);
    }
    seat.append(weapon);
    felt.append(seat);
  });
  brief.append(el('h2',title));
  for(const note of notes)brief.append(el('p',note));
  table.append(felt);
  const hand=el('section',undefined,'western-hand-zone');
  const cards=el('div',undefined,'west-hand');
  const available=el('div',undefined,'dev-actions west-choices');
  if(room.me>=0){
    hand.append(el('h3','내 손패 · '+west.hand.length+'장'));
    west.hand.forEach(id=>{
      const matches=options.filter(o=>o.key.startsWith(actions[id])||o.key==='discard:'+id);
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
  for(const o of options.filter(o=>['end','hit'].includes(o.key)))footer.append(button(o.label,()=>choose(o.key)));
  if(room.phase==='end'&&room.me===0)footer.append(button(room.practice?'다시 연습하기':'대기방으로',()=>act('reset')));
  table.append(footer);board.append(table);
}
