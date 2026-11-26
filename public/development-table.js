import {westernTable} from './western-table.js';
let lastRoll,lastPot,cipherSelection;
export function developmentTable(room,brief,board,{el,button,act,dieFace}){
  if(room.panel.west)return westernTable(room,brief,board,{el,button,act});
  const p=room.panel,choose=k=>act('choose',{choice:k});
  brief.append(el('h2',p.title));
  for(const note of p.codeClues?p.notes.filter(note=>!note.includes('에게 보이는 ')):p.notes)brief.append(el('p',note));
  if(p.codeClues?.length){
    const log=el('details',undefined,'session-journal');
    log.append(el('summary','단서 · '+p.codeClues.at(-1)));
    for(const clue of [...p.codeClues].reverse())log.append(el('p',clue));
    brief.append(log);
  }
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
  if(p.stones){
    const piles=el('div',undefined,'pebble-piles');
    p.stones.forEach((count,index)=>{
      const tray=el('article'),pebbles=el('div',undefined,'pebbles');
      pebbles.setAttribute('aria-hidden','true');
      for(let j=0;j<count;j++)pebbles.append(el('i'));
      tray.append(el('strong',(index+1)+'번 더미 · '+count+'개'),pebbles);
      const choices=el('div',undefined,'pebble-choices');
      options.filter(o=>o.key.startsWith(index+':')).forEach(o=>{
        const b=button(o.key.split(':')[1]+'개',()=>choose(o.key));b.setAttribute('aria-label',o.label);choices.append(b);
      });
      tray.append(choices);piles.append(tray);
    });
    center.append(piles);
  }
  if(p.fifteen){
    const tiles=el('div',undefined,'number-tiles');
    for(let n=1;n<=9;n++){
      const owner=p.fifteen.findIndex(row=>row.includes(n)),o=options.find(o=>o.key===String(n));
      const tile=button(String(n),()=>choose(o.key),'fifteen-tile');
      tile.disabled ||= !o;tile.dataset.owner=owner;tile.classList.toggle('last-number',p.lastNumber===n);
      tile.setAttribute('aria-label',owner===-1?n+' 가져가기':n+' · '+room.players[owner].name+'의 타일');tiles.append(tile);
    }
    const players=el('div',undefined,'number-owners');
    p.fifteen.forEach((numbers,i)=>players.append(el('span',room.players[i].name+' · '+(numbers.join(', ')||'–'))));
    center.append(tiles,players);
  }
  if(p.feature){
    const offer=el('div',undefined,'chip-offer'),stack=el('div',undefined,'chip-stack');
    const key=room.matchId+'/'+p.feature;
    const animate=lastPot?.key===key&&p.chipPot>lastPot.count;
    lastPot={key,count:p.chipPot};
    for(let n=0;n<Math.min(p.chipPot,18);n++){
      const chip=el('i');chip.style.setProperty('--layer',n);
      if(animate&&n===Math.min(p.chipPot,18)-1)chip.className='chip-arrives';
      stack.append(chip);
    }
    stack.setAttribute('aria-hidden','true');
    offer.append(el('strong',p.feature,'number-card'),stack,el('b','쌓인 칩 '+p.chipPot+'개'));center.append(offer);
  }
  if(p.lights){const grid=el('div',undefined,'lamp-grid');
    p.lights.forEach((v,i)=>{const b=button('',()=>choose(String(i)),'lamp');
      b.append(el('i'));
      b.classList.toggle('lit',v);b.disabled ||= !options.some(o=>o.key===String(i));b.setAttribute('aria-label',(i+1)+'번 전등 '+(v?'켜짐':'꺼짐'));grid.append(b);});center.append(grid);}
  if(p.diceGame){
    const deck=el('div',undefined,'yacht-deck');
    const stored=el('div',undefined,'yacht-slots'),tray=el('div',undefined,'yacht-tray');
    const rollKey=[room.matchId,room.turn,room.round,p.diceGame.rolls].join('/');
    const rolled=lastRoll!==rollKey;
    lastRoll=rollKey;
    p.diceGame.values.forEach((n,i)=>{
      const k='hold:'+i,held=Boolean(p.diceGame.held&(1<<i));
      const b=button('',()=>choose(k),'yacht-piece');
      b.append(dieFace(n));b.setAttribute('aria-label',(i+1)+'번 주사위 '+n+'눈 '+(held?'고정 해제':'고정'));
      b.setAttribute('aria-pressed',String(held));b.disabled ||= !options.some(o=>o.key===k);
      if(rolled&&!held){b.classList.add('yacht-rolling');b.style.animationDelay=i*40+'ms';}
      const slot=el('span',undefined,'yacht-slot');if(held)slot.append(b);else tray.append(b);
      stored.append(slot);
    });
    const roll=options.find(o=>o.key==='roll');
    deck.append(el('strong','보관 슬롯'),stored,el('strong','굴림판'),tray);
    if(roll)deck.append(control(roll));
    center.append(deck);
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
  if(room.game==='code777'){
    const art=el('img',undefined,'felt-emblem');
    art.src='/'+room.game+'.webp';art.alt='';
    center.append(art);
  }
  const racks=el('div',undefined,'table-ring');
  const cipherKey=[room.matchId,room.revision].join('/');
  if(cipherSelection?.match!==cipherKey)cipherSelection={match:cipherKey,tile:null};
  let updateCipher;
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
    if(p.codeTiles){
      seat.append(el('small',p.codePoints[j]+' / 3점'));
      const tiles=el('div',undefined,'cipher-tiles');
      for(const tile of p.codeTiles[j]){
        const block=el('span',undefined,'cipher-tile code-tile');
        if(tile){block.dataset.shape=tile.shape;block.append(el('b',tile.symbol),el('strong',String(tile.number)));}
        else{block.classList.add('concealed');block.textContent='?';}
        tiles.append(block);
      }
      seat.append(tiles);racks.append(seat);return;
    }
    if(p.cipher){
      const tiles=el('div',undefined,'cipher-tiles');
      p.cipher[j].forEach((tile,slot)=>{
        const key=j+':'+slot+':';
        const targetable=options.some(o=>o.key.startsWith(key));
        const b=button(tile.number??'?',()=>{
          cipherSelection.tile=key;
          for(const item of racks.querySelectorAll('.cipher-tile'))item.setAttribute('aria-pressed',String(item===b));
          updateCipher?.();
        },'cipher-tile '+(tile.black?'black-tile':'white-tile')+(tile.open?' exposed':''));
        b.disabled ||= !targetable;b.setAttribute('aria-pressed',String(cipherSelection.tile===key));
        b.setAttribute('aria-label',who+'의 '+(slot+1)+'번째 '+(tile.black?'흑':'백')+' 타일 · '+(tile.number??'비공개'));
        tiles.append(b);
      });
      seat.append(tiles);racks.append(seat);return;
    }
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
  if(p.stones||p.fifteen)scene.classList.add('duel-scene');
  if(p.diceGame)scene.classList.add('yacht-scene');
  if(p.cipher||p.codeTiles)scene.classList.add('cipher-scene');
  if(p.lights)scene.classList.add('lights-scene');
  table.append(scene);
  const guesses=options.filter(o=>o.key.startsWith('guess:')||/^\d+:\d+:\d+$/.test(o.key));
  const guessKeys=new Set(guesses.map(o=>o.key));
  for(const o of options){
    if(p.stones||p.fifteen||p.lights||p.diceGame&&o.key==='roll'||o.key==='bell'||o.key==='flip'||o.key.startsWith('hold:')||guessKeys.has(o.key))continue;
    actions.append(control(o));
  }
  if(p.cipher&&guesses.length){
    const input=el('div',undefined,'cipher-guess');actions.append(input);
    updateCipher=()=>{
      const moves=guesses.filter(o=>cipherSelection.tile&&o.key.startsWith(cipherSelection.tile));
      if(!moves.length){input.replaceChildren(el('p','상대의 타일을 먼저 누르세요.'));return;}
      const label=el('label','예상 숫자'),select=el('select');
      for(const o of moves){const opt=el('option',o.key.split(':').at(-1));opt.value=o.key;select.append(opt);}
      label.append(select);input.replaceChildren(label,button('추리 확정',()=>choose(select.value)));
    };
    updateCipher();
  }else if(guesses.length){
    const label=el('label','내 추리'),select=el('select');select.dataset.choice='deduction-'+room.game;
    guesses.forEach(o=>{const opt=el('option',o.label);opt.value=o.key;select.append(opt);});label.append(select);
    actions.append(label,button('추리 확정',()=>choose(select.value)));
  }
  if(room.phase==='end'&&room.me===0)actions.append(button(room.practice?'다시 연습하기':'대기방으로',()=>act('reset')));
  table.append(actions);board.append(table);
}
