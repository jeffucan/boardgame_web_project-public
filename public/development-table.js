export function developmentTable(room,brief,board,{el,button,act}){
  const p=room.panel,choose=k=>act('choose',{choice:k});
  brief.append(el('h2',p.title));
  for(const note of p.notes)if(!note.startsWith('내 손패 · '))brief.append(el('p',note));
  const table=el('section',undefined,'dev-table');
  const scene=el('div',undefined,'table-scene');
  const center=el('div',undefined,'table-center');
  scene.append(center);
  const actions=el('div',undefined,'dev-actions');
  const control=o=>button(o.label,()=>choose(o.key));
  const options=p.options;
  if(p.pegs){
    const towers=el('div',undefined,'hanoi-pegs');
    p.pegs.forEach((r,i)=>{const peg=el('div',undefined,'hanoi-peg');
      for(const n of [...r].reverse()){const disc=el('b',String(n));disc.style.width=(28+n*20)+'%';peg.append(disc);}
      peg.append(el('small',(i+1)+'번'));towers.append(peg);});center.append(towers);
  }
  if(p.feature)center.append(el('strong',p.feature,'number-card'));
  if(p.lights){const grid=el('div',undefined,'lamp-grid');
    p.lights.forEach((v,i)=>{const b=button(v?'●':'○',()=>choose(String(i)),'lamp');
      b.classList.toggle('lit',v);b.disabled ||= !options.some(o=>o.key===String(i));b.setAttribute('aria-label',(i+1)+'번 전등 '+(v?'켜짐':'꺼짐'));grid.append(b);});center.append(grid);}
  if(p.diceGame){
    const tray=el('div',undefined,'yacht-tray');
    p.diceGame.values.forEach((n,i)=>{const k='hold:'+i,b=button(['⚀','⚁','⚂','⚃','⚄','⚅'][n-1],()=>choose(k));
      b.setAttribute('aria-label',(i+1)+'번 주사위 '+n+'눈 고정');b.setAttribute('aria-pressed',String(Boolean(p.diceGame.held&(1<<i))));
      b.disabled ||= !options.some(o=>o.key===k);tray.append(b);});center.append(tray);
    const sheet=el('details');sheet.append(el('summary','전체 점수표'));
    p.sheets.forEach((scores,i)=>{sheet.append(el('strong',room.players[i].name),el('p',scores.map((v,j)=>p.labels[j]+' '+(v??'–')).join(' · ')));});center.append(sheet);
  }
  const ring=options.find(o=>o.key==='bell');
  if(room.game==='halli'){
    const bell=button('🔔',()=>choose('bell'),'table-bell');
    bell.disabled ||= !ring;
    bell.setAttribute('aria-label','종 치기');
    center.append(bell);
    const flip=options.find(o=>o.key==='flip');
    if(flip)center.append(control(flip));
  }
  if(room.game==='bang'||room.game==='code777'||room.game==='davinci'){
    const art=el('img',undefined,'felt-emblem');
    art.src='/'+room.game+'.webp';art.alt='';
    center.append(art);
  }
  const racks=el('div',undefined,'table-ring');
  const order=p.zones.map((_,i)=>i);
  if(room.me>=0)order.push(...order.splice(0,room.me));
  order.forEach((j,index)=>{
    const [who,...lines]=p.zones[j];
    const seat=el('article',undefined,'table-position');
    const angle=Math.PI/2+index*2*Math.PI/order.length;
    seat.style.setProperty('--x',(50+37*Math.cos(angle))+'%');
    seat.style.setProperty('--y',(50+36*Math.sin(angle))+'%');
    seat.classList.toggle('current',room.turn===j);
    seat.classList.toggle('mine',room.me===j);
    const f=p.fruit?.[j];
    if(p.fruit)seat.append(el('b',f?['🍓','🍌','🟣','🍋‍🟩'][f.f].repeat(f.n):'✦',f?'fruit-face':'fruit-face card-back'));
    seat.append(el('strong',who+(room.me===j?' · 나':'')));
    for(const line of lines){
      if(!line||f&&line===lines[0])continue;
      if(['code777','davinci'].includes(room.game)){
        const tiles=el('div',undefined,'rack-tiles');
        for(const value of line.split(/\s+/u))tiles.append(el('b',value,value.startsWith('흑')?'black-tile':''));
        seat.append(tiles);
      }else seat.append(el('small',line));
    }
    racks.append(seat);
  });
  if(racks.childElementCount)scene.append(racks);
  else scene.classList.add('solo-scene');
  table.append(scene);
  const hand=p.notes.find(line=>line.startsWith('내 손패 · '));
  if(hand&&hand!=='내 손패 · 없음'){
    const cards=el('div',undefined,'western-hand');
    for(const name of hand.slice('내 손패 · '.length).split(' / ')){
      const signature={'뱅!':'✴','빗나감!':'↝','맥주':'🍺','역마차':'☷','소총':'➶'};
      cards.append(el('span',signature[name]+' '+name));
    }
    table.append(cards);
  }
  const guesses=options.filter(o=>o.key.startsWith('guess:')||/^\d+:\d+:\d+$/.test(o.key));
  const guessKeys=new Set(guesses.map(o=>o.key));
  for(const o of options){
    if(p.lights||o.key==='bell'||o.key==='flip'||o.key.startsWith('hold:')||guessKeys.has(o.key))continue;
    actions.append(control(o));
  }
  if(guesses.length){
    const label=el('label','내 추리'),select=el('select');select.dataset.choice='deduction-'+room.game;
    guesses.forEach(o=>{const opt=el('option',o.label);opt.value=o.key;select.append(opt);});label.append(select);
    actions.append(label,button('추리 확정',()=>choose(select.value)));
  }
  if(room.phase==='end'&&room.me===0)actions.append(button(room.practice?'다시 연습하기':'대기방으로',()=>act('reset')));
  table.append(actions);board.append(table);
}
