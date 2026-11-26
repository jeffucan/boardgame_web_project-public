import {seats,shuffle,panel,option,finish,result} from './table-utils.js';
const next=s=>{s.turn=(s.turn+1)%s.players.length;};
const sorted=values=>[...values].sort((a,b)=>a-b);
const score=(cards,chips)=>cards.reduce((sum,n)=>sum+(cards.includes(n-1)?0:n),-chips);
function thanksStart(s){
  s.phase='play';s.turn=0;
  const n=s.players.length;
  s.table={deck:shuffle(seats(33).map(i=>i+3)).slice(9),pot:0,hands:s.players.map(()=>[]),chips:s.players.map(()=>n===7?7:n===6?9:11)};
}
function thanksView(s,i){
  const t=s.table,p=panel('받을까요, 넘길까요?');
  p.feature=t.deck.at(-1)?.toString()??'끝';p.chipPot=t.pot;p.notes=['카드 위의 칩 '+t.pot+'개 · 남은 카드 '+t.deck.length+'장'];
  if(i>=0)p.notes.push('내 칩 '+t.chips[i]+'개');
  s.players.forEach((pl,j)=>p.zones.push([pl.name,sorted(t.hands[j]).join(' · ')||'받은 카드 없음',s.phase==='end'?score(t.hands[j],t.chips[j])+'점':'']));
  if(s.turn===i){p.options=[option('take','카드와 칩 받기')];if(t.chips[i])p.options.push(option('pass','칩 1개 내고 넘기기'));}
  return result(s,p);
}
function thanksMove(s,i,k){
  const t=s.table;
  if(k==='pass'){t.chips[i]--;t.pot++;next(s);return;}
  t.hands[i].push(t.deck.pop());t.chips[i]+=t.pot;t.pot=0;
  if(!t.deck.length){const scores=t.hands.map((h,j)=>score(h,t.chips[j]));finish(s,seats(scores.length).filter(j=>scores[j]===Math.min(...scores)));}
}
export const nothanks=[thanksStart,thanksView,thanksMove];

const shapes=['●','▲','■','◆','✦','⬟','✚'];
const numberOn=tile=>Number(String(tile).split(':')[0]);
const shapeOn=tile=>{
  const [n,copy=0]=String(tile).split(':').map(Number);
  return (n-1+copy)%shapes.length;
};
const sortRack=tiles=>[...tiles].sort((a,b)=>numberOn(a)-numberOn(b));
function codeStart(s){
  s.phase='play';s.turn=0;
  const deck=shuffle(seats(7).flatMap(i=>seats(i+1).map(copy=>(i+1)+':'+copy)));
  s.table={racks:s.players.map(()=>sortRack(deck.splice(0,3))),deck,points:Array(s.players.length).fill(0),history:[],clues:shuffle(seats(7).map(n=>n+1)),message:''};
}
function codeView(s,i){
  const t=s.table,p=panel('내 받침대의 숫자 세 개',[t.message,...t.history.map(h=>s.players[h.seat].name+'에게 보이는 '+h.number+'은 '+h.count+'개')].filter(Boolean));
  p.zones=s.players.map((pl,j)=>[pl.name,i<0||i===j&&s.phase!=='end'?'?　?　?':t.racks[j].map(numberOn).join('　')]);
  p.codePoints=t.points??Array(s.players.length).fill(0);
  p.codeTiles=t.racks.map((rack,j)=>rack.map(tile=>i<0||i===j&&s.phase!=='end'?null:{number:numberOn(tile),shape:shapeOn(tile),symbol:shapes[shapeOn(tile)]}));
  p.codeClues=t.history.map(h=>s.players[h.seat].name+'에게 보이는 '+h.number+' '+h.count+'개'+(h.shapeCounts?.length?' · '+h.shapeCounts.map((c,j)=>c?shapes[j]+' '+c+'개':'').filter(Boolean).join(' / '):''));
  if(i===s.turn){
    p.options=[option('clue','질문 카드 공개')];
    const visible=t.racks.flatMap((rack,j)=>i===j?[]:rack.map(numberOn));
    for(let a=1;a<=7;a++)for(let b=a;b<=7;b++)for(let c=b;c<=7;c++){
      const rack=[a,b,c];
      if(!rack.every(n=>visible.filter(v=>v===n).length+rack.filter(v=>v===n).length<=n))continue;
      p.options.push(option('guess:'+rack.join(''),rack.join(' · ')));
    }
  }
  return result(s,p);
}
function codeMove(s,i,k){
  const t=s.table;
  if(k==='clue'){
    if(!t.clues.length)t.clues=shuffle(seats(7).map(n=>n+1));
    const number=t.clues.pop(),visible=t.racks.flatMap((r,j)=>i===j?[]:r);
    const count=visible.filter(v=>numberOn(v)===number).length;
    const shapeCounts=shapes.map((_,j)=>visible.filter(v=>shapeOn(v)===j).length);
    t.history.push({seat:i,number,count,shapeCounts});t.history=t.history.slice(-60);
  }else{
    t.points??=Array(s.players.length).fill(0);
    const correct=k.slice(6)===t.racks[i].map(numberOn).join('');
    if(correct&&++t.points[i]===3)return finish(s,[i]);
    const old=t.racks[i];t.racks[i]=sortRack(t.deck.splice(0,3));
    t.deck=shuffle([...t.deck,...old]);t.history=[];
    t.message=correct?s.players[i].name+' 님이 맞혔어요. '+t.points[i]+' / 3점':
      s.players[i].name+' 님이 잘못 선언했어요. 새 단서를 모으세요.';
  }
  next(s);
}
export const code777=[codeStart,codeView,codeMove];

const tileName=v=>v%2?'백':'흑';
const tileNumber=v=>Math.floor(v/2);
function alive(t,j){return t.racks[j].some(x=>!t.open.includes(x));}
function davinciStart(s){
  s.phase='play';s.turn=0;
  const deck=shuffle(seats(24));
  s.table={deck,racks:s.players.map(()=>sorted(deck.splice(0,s.players.length===4?3:4))),open:[],draw:null,stage:'draw',message:''};
}
function davinciView(s,i){
  const t=s.table,p=panel(t.stage==='draw'?'가져올 타일의 색을 고르세요':'상대 타일의 숫자를 추리하세요',[t.message,'남은 타일 '+t.deck.length+'개'].filter(Boolean));
  p.cipher=t.racks.map((rack,j)=>rack.map(v=>({
    black:v%2===0,open:t.open.includes(v),
    number:j===i||t.open.includes(v)||s.phase==='end'?tileNumber(v):null
  })));
  t.racks.forEach((r,j)=>p.zones.push([s.players[j].name,r.map(v=>tileName(v)+(j===i||t.open.includes(v)||s.phase==='end'?tileNumber(v):'?')+(t.open.includes(v)?'✓':'')).join('　')]));
  if(i===s.turn){
    if(t.draw!==null)p.notes.push('이번에 뽑은 타일 · '+tileName(t.draw)+tileNumber(t.draw));
    if(t.stage==='draw'){
      for(const color of [0,1])if(t.deck.some(v=>v%2===color))p.options.push(option('draw:'+color,(color?'백':'흑')+' 타일 뽑기'));
    }else{
      if(t.stage==='again')p.options.push(option('stop','여기서 멈추기'));
      for(const [j,r] of t.racks.entries())if(j!==i)r.forEach((v,slot)=>{
        if(!t.open.includes(v))for(const n of seats(12)){
          const id=n*2+v%2;
          if(t.open.includes(id)||t.racks[i].includes(id)||id===t.draw)continue;
          p.options.push(option([j,slot,n].join(':'),s.players[j].name+' · '+(slot+1)+'번째 '+tileName(v)+' 타일 → '+n));
        }
      });
    }
  }
  return result(s,p);
}
function davinciMove(s,i,k){
  const t=s.table;
  if(k.startsWith('draw:')){const color=+k.slice(5);t.draw=t.deck.splice(t.deck.findIndex(v=>v%2===color),1)[0];t.stage='guess';return;}
  if(k!=='stop'){
    const [j,slot,n]=k.split(':').map(Number),v=t.racks[j][slot],correct=tileNumber(v)===n;
    t.message=s.players[i].name+' → '+s.players[j].name+' '+(slot+1)+'번째 타일 '+n+' · '+(correct?'정답':'오답');
    if(correct){
      t.open.push(v);
      if(seats(s.players.length).filter(j=>alive(t,j)).length===1)return finish(s,[i]);
      t.stage='again';return;
    }
    // With an empty stock, a wrong guess exposes the first concealed tile on the guesser's rack.
    t.open.push(t.draw??t.racks[i].find(v=>!t.open.includes(v)));
  }
  if(t.draw!==null){t.racks[i]=sorted([...t.racks[i],t.draw]);t.draw=null;}
  const live=seats(s.players.length).filter(j=>alive(t,j));
  if(live.length===1)return finish(s,live);
  do{next(s);}while(!alive(t,s.turn));
  t.stage=t.deck.length?'draw':'guess';
}
export const davinci=[davinciStart,davinciView,davinciMove];

