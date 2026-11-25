export function developmentTable(room,brief,board,{el,button,act}){
  const p=room.panel,choose=k=>act('choose',{choice:k});
  brief.append(el('h2',p.title));
  for(const note of p.notes)brief.append(el('p',note));
  const table=el('section',undefined,'dev-table');
  const actions=el('div',undefined,'dev-actions');
  const control=o=>button(o.label,()=>choose(o.key));
  const options=p.options;
  if(p.pegs){
    const towers=el('div',undefined,'hanoi-pegs');
    p.pegs.forEach((r,i)=>{const peg=el('div',undefined,'hanoi-peg');
      for(const n of [...r].reverse()){const disc=el('b',String(n));disc.style.width=(28+n*20)+'%';peg.append(disc);}
      peg.append(el('small',(i+1)+'번'));towers.append(peg);});table.append(towers);
  }
  if(p.feature)table.append(el('strong',p.feature,'number-card'));
  if(p.lights){const grid=el('div',undefined,'lamp-grid');
    p.lights.forEach((v,i)=>{const b=button(v?'●':'○',()=>choose(String(i)),'lamp');
      b.classList.toggle('lit',v);b.disabled ||= !options.some(o=>o.key===String(i));b.setAttribute('aria-label',(i+1)+'번 전등 '+(v?'켜짐':'꺼짐'));grid.append(b);});table.append(grid);}
  if(p.diceGame){
    const tray=el('div',undefined,'yacht-tray');
    p.diceGame.values.forEach((n,i)=>{const k='hold:'+i,b=button(['⚀','⚁','⚂','⚃','⚄','⚅'][n-1],()=>choose(k));
      b.setAttribute('aria-label',(i+1)+'번 주사위 '+n+'눈 고정');b.setAttribute('aria-pressed',String(Boolean(p.diceGame.held&(1<<i))));
      b.disabled ||= !options.some(o=>o.key===k);tray.append(b);});table.append(tray);
    const sheet=el('details');sheet.append(el('summary','전체 점수표'));
    p.sheets.forEach((scores,i)=>{sheet.append(el('strong',room.players[i].name),el('p',scores.map((v,j)=>p.labels[j]+' '+(v??'–')).join(' · ')));});table.append(sheet);
  }
  const racks=el('div',undefined,'dev-racks');
  p.zones.forEach(([who,...lines],j)=>{const rack=el('article');rack.append(el('strong',who));
    const f=p.fruit?.[j];if(f)rack.append(el('b',['🍓','🍌','🟣','🍋‍🟩'][f.f].repeat(f.n),'fruit-face'));
    for(const line of lines)if(line)rack.append(el('span',line));racks.append(rack);});
  if(racks.childElementCount)table.append(racks);
  const guesses=options.filter(o=>o.key.startsWith('guess:')||/^\d+:\d+:\d+$/.test(o.key));
  const guessKeys=new Set(guesses.map(o=>o.key));
  for(const o of options){
    if(p.lights||o.key.startsWith('hold:')||guessKeys.has(o.key))continue;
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

