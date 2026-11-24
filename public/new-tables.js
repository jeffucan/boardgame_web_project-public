import {mineCard} from './rules/saboteur.js';
const inks=['#b34a3a','#337092','#af7726','#705880'];
const tools=['곡괭이','수레','등불'];
let draft={};
export function drawNewTable(room,brief,board,{el,button,act}){
  const p=room.panel,me=room.me,turn=room.turn===me&&room.phase==='play';
  const key=[room.code,room.matchId,room.gameVersion,me].join('/');
  if(draft.key!==key)draft={key,mode:'m',slot:null,rot:false,wall:null};
  const choose=key=>act('choose',{choice:key,matchId:room.matchId});
  const actions=new Map(p.options.map(o=>[o.key,o.label]));
  const title=room.phase==='end'?p.title:'';
  if(title)brief.append(el('h2',title));
  const color=(node,i)=>{node.style.setProperty('--piece',inks[i]);return node;};
  const stage=el('section',undefined,'hands-on');board.append(stage);
  const caption=(text)=>el('p',text,'board-hint');
  if(p.four){
    const t=p.four,grid=el('div',undefined,'drop-board');
    const legends=el('div',undefined,'piece-legend');
    room.players.forEach((pl,i)=>legends.append(color(el('span',pl.name+' · '+(i?'노랑':'빨강')),i)));
    stage.append(legends,grid);
    for(let c=0;c<7;c++){
      const col=button('',()=>choose(String(c)),'drop-column');col.disabled ||= !actions.has(String(c));col.setAttribute('aria-label',(c+1)+'열에 놓기');
      for(let r=0;r<6;r++){
        const k=r*7+c,slot=el('span',undefined,'drop-hole s'+t.cells[k]);if(k===t.last)slot.classList.add('last');if(t.line.includes(k))slot.classList.add('winning');col.append(slot);
      }
      col.append(el('small',String(c+1)));grid.append(col);
    }
    if(turn)brief.append(caption('말을 떨어뜨릴 열을 누르세요.'));
  }
  if(p.race){
    const t=p.race,arrows=['↑','→','↓','←'],legends=el('div',undefined,'piece-legend');
    room.players.forEach((pl,i)=>legends.append(color(el('span',arrows[t.edges[i]]+' '+pl.name+' · 울타리 '+t.stock[i]),i)));
    const modes=el('div',undefined,'table-tools'),grid=el('div',undefined,'race-board'),hint=caption('');
    const confirm=button('이곳에 울타리 놓기',()=>choose(draft.wall));
    stage.append(legends,modes,grid,hint,confirm);
    function paint(){
      modes.replaceChildren();grid.replaceChildren();
      for(const [mode,text] of [['m','말 이동'],['h','가로 울타리'],['v','세로 울타리']]){
        const b=button(text,()=>{draft.mode=mode;draft.wall=null;paint();});b.setAttribute('aria-pressed',String(mode===draft.mode));b.disabled ||= !turn||(mode!=='m'&&!t.stock[me]);modes.append(b);
      }
      const wall=(v,x,y,preview)=>{
        const w=el('i',undefined,'race-wall '+v+(preview?' preview':''));w.style.setProperty('--x',x);w.style.setProperty('--y',y);grid.append(w);
      };
      for(let k=0;k<81;k++){
        const move='m:'+k,own=t.pawns.indexOf(k),cell=button('',()=>choose(move),'race-square');
        cell.disabled ||= draft.mode!=='m'||!actions.has(move);cell.setAttribute('aria-label','ABCDEFGHI'[k%9]+(1+Math.floor(k/9))+' 이동');
        if(own>=0)cell.append(color(el('b',arrows[t.edges[own]],'race-pawn'),own));
        grid.append(cell);
      }
      t.walls.forEach(([v,x,y])=>wall(v,x,y,false));
      if(draft.mode!=='m'&&turn){
        for(const key of actions.keys()){
          const [v,x,y]=key.split(':');if(v!==draft.mode)continue;
          const pin=button('·',()=>{draft.wall=key;paint();},'race-anchor');
          pin.style.setProperty('--x',x);pin.style.setProperty('--y',y);pin.setAttribute('aria-label',actions.get(key));grid.append(pin);
        }
        if(draft.wall){const [v,x,y]=draft.wall.split(':');wall(v,x,y,true);}
      }
      hint.textContent=!turn?(title||'상대가 둘 차례예요.'):draft.mode==='m'?'밝은 점을 눌러 말을 이동하세요. 내 목표 방향은 '+arrows[t.edges[me]]+'예요.':draft.wall?actions.get(draft.wall)+' · 위치를 확인하세요.':'기둥 사이의 점을 눌러 울타리 위치를 미리 보세요.';
      confirm.hidden=!draft.wall||!turn;
    }
    paint();
  }
  if(p.mine){
    const m=p.mine;
    const personal=el('div',undefined,'mine-personal');personal.append(el('strong',room.spectating?'공개 갱도':'내 역할 · '+m.role),el('span',room.round+' / 3라운드 · '+(room.spectating?'':'내 금 '+m.personal+'개 · ')+'더미 '+m.deck+'장'));
    stage.append(personal);
    const players=el('div',undefined,'mine-seats');
    room.players.forEach((pl,i)=>players.append(el('span',pl.name+' · '+(m.roles?m.roles[i]+' · ':'')+(m.scores?m.scores[i]+'금':m.blocked[i].length?m.blocked[i].map(k=>tools[k]+' 고장').join(', '):'도구 정상'))));
    stage.append(players);
    const scroll=el('div',undefined,'mine-scroll'),grid=el('div',undefined,'mine-board');
    scroll.append(grid);stage.append(scroll);
    if(m.recent.length){
      const record=el('details',undefined,'mine-record');record.append(el('summary',m.recent.at(-1)));
      const list=el('ol');for(const line of [...m.recent].reverse())list.append(el('li',line));record.append(list);stage.append(record);
    }
    const hand=el('div',undefined,'mine-hand'),controls=el('div',undefined,'table-tools'),hint=caption('');
    stage.append(hint,hand,controls);
    function road(mask,dead){
      const tile=el('span',undefined,'road-art'+(dead?' dead':''));
      for(let d=0;d<4;d++)if(mask&(1<<d))tile.append(el('i',undefined,'road-'+d));return tile;
    }
    function paint(){
      grid.replaceChildren();hand.replaceChildren();controls.replaceChildren();
      const c=m.hand[draft.slot],path=c&&['p','d'].includes(c[0]),mask=path?Number(c.slice(1)):0;
      const facing=draft.rot?((mask>>2)|((mask&3)<<2)):mask;
      const opts=p.options.filter(o=>o.key.startsWith(draft.slot+':')),targets=new Map();
      for(const o of opts){
        const [,type,a,b]=o.key.split(':');
        if(type==='dig'&&Number(a)===facing)targets.set(b,o.key);
        if(type==='fall')targets.set(a,o.key);
        if(type==='map')targets.set(m.goals[a].k,o.key);
      }
      const coords=[...Object.keys(m.board),...m.goals.map(g=>g.k),...targets.keys()].map(k=>k.split(',').map(Number));
      const xs=coords.map(a=>a[0]),ys=coords.map(a=>a[1]);
      const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
      grid.style.setProperty('--cols',x1-x0+1);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const k=x+','+y,tile=m.board[k],j=m.goals.findIndex(g=>g.k===k),g=m.goals[j],target=targets.get(k);
        const cell=target?button('',()=>choose(target),'mine-cell legal'):el('span',undefined,'mine-cell');
        if(tile)cell.append(road(tile.mask,tile.dead));
        if(k==='0,0')cell.append(el('small','입구'));
        if(g)cell.append(el('b',(j+1)+' · '+(g.kind||'?'),'goal-stamp'));
        if(target){cell.setAttribute('aria-label',actions.get(target));if(!cell.childElementCount)cell.textContent='+';}
        grid.append(cell);
      }
      m.hand.forEach((card,j)=>{
        const b=button('',()=>{draft.slot=j;draft.rot=false;paint();},'mine-card');
        const path=['p','d'].includes(card[0]);b.append(path?road(j===draft.slot?facing:Number(card.slice(1)),card[0]==='d'):el('span',card==='map'?'⌖':card==='fall'?'◆':card[0]==='r'?'＋':'×','tool-symbol'),el('strong',mineCard(card)));
        b.disabled ||= !turn||m.stage!=='dig';b.setAttribute('aria-pressed',String(draft.slot===j));hand.append(b);
      });
      hint.textContent=title||(!turn?'다른 플레이어의 차례예요.':m.stage==='next'?'역할과 정산을 확인하세요.':m.stage==='reward'?'내가 받을 금 카드를 골라 주세요.':c?mineCard(c)+(targets.size?' · 밝은 칸을 눌러 사용하세요.':' · 아래에서 행동을 고르세요.'):'내 손패에서 카드 한 장을 고르세요.');
      if(turn&&path&&((mask>>2)|((mask&3)<<2))!==mask)controls.append(button('180° 회전',()=>{draft.rot=!draft.rot;paint();}));
      for(const o of m.stage==='dig'?opts:p.options){
        const type=o.key.split(':')[1];if(['dig','fall','map'].includes(type))continue;
        controls.append(button(o.label,()=>choose(o.key),type==='discard'?'quiet':''));
      }
    }
    paint();
  }
  if(room.phase==='end'&&me===0)brief.append(button(room.practice?'다시 연습하기':'대기실로',()=>act('reset')));
  if(!brief.childElementCount)brief.hidden=true;
}
