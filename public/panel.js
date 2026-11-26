import {developmentTable} from './development-table.js';
import {additions} from './developing.js';
import {drawNewTable} from './new-tables.js';
import {piece,portrait} from './club-art.js';
import {drawRing} from './playing-surfaces.js';
function handCards(el,title,hand,family){
  const section=el('section',undefined,'ceremony-hand');
  section.append(el('h3',title));
  const cards=el('div',undefined,'court-row');
  for(const role of hand){
    const card=el('div',undefined,'court-card');
    const image=portrait(family,role);if(image)card.append(image);
    card.append(el('strong',role));cards.append(card);
  }
  if(!hand.length)cards.append(el('p','남은 카드 없음'));
  section.append(cards);return section;
}
const avalonAbilities={
  '멀린':'게임이 시작되면 악의 세력이 누구인지 알아요. 선이 원정을 세 번 성공해도 암살자에게 정체를 들키면 악이 이겨요.',
  '퍼시벌':'멀린과 모르가나 두 사람이 누구인지 알아요. 둘 중 누가 진짜 멀린인지는 직접 판단해야 해요.',
  '모르가나':'퍼시벌에게 멀린 후보로 보여요. 악의 세력을 알고, 원정대에 들어가면 성공이나 실패를 낼 수 있어요.',
  '암살자':'선이 원정을 세 번 성공하면 멀린이라고 생각하는 사람을 한 명 지목해요. 맞히면 악의 승리예요.',
  '모드레드의 하수인':'다른 악의 세력을 알아요. 원정대에 들어가면 성공이나 실패를 낼 수 있어요.',
  '아서 왕의 충성스러운 신하':'시작할 때 다른 사람의 역할을 알 수 없어요. 원정대에 들어가면 성공만 낼 수 있어요.'
};
let avalonHelp={key:null,expanded:false};
function avalonRole(room,el){
  const {role,side}=room.panel.quest;
  const key=[room.code,room.matchId,role].join('/');
  if(avalonHelp.key!==key)avalonHelp={key,expanded:false};
  const details=el('details',undefined,'ceremony-hand avalon-role-help');
  details.open=avalonHelp.expanded;
  const summary=el('summary',undefined,'court-card');
  const art=portrait('avalon',role);if(art)summary.append(art);
  summary.append(el('small','내 역할 · '+side+' 진영'),el('strong',role),el('span','능력 보기'));
  const copy=el('div',undefined,'avalon-ability');
  copy.append(el('strong',role+'의 능력'),el('p',avalonAbilities[role]));
  details.append(summary,copy);
  details.addEventListener('toggle',()=>{if(avalonHelp.key===key)avalonHelp.expanded=details.open;});
  return details;
}
const seatColors=['#a7394d','#2b65a3','#14705e','#774aa2','#98620e'];
function casinoDice(el, dieFace, face, count, owner, color) {
  const group = el('span', undefined, 'casino-dice');
  group.title = owner + ' · ' + face + '눈 ' + count + '개';
  group.setAttribute('role', 'img');
  group.setAttribute('aria-label', group.title);
  group.style.setProperty('--die-color', color ?? '#fff');
  group.style.setProperty('--pip-color', color ? '#fff' : '#27344c');
  for (let i = 0; i < count; i++) {
    const die = dieFace(face);
    die.setAttribute('aria-hidden', 'true');
    group.append(die);
  }
  return group;
}
function casinoEarnings(room,el){
  const {totals,latest}=room.panel.earnings;
  const money=value=>'$'+value.toLocaleString('en-US');
  const strip=el('section',undefined,'casino-earnings');
  strip.append(el('h3','공개 상금'));
  const rows=el('ul');
  totals.forEach((value,i)=>{
    const row=el('li');
    row.append(el('span',room.players[i].name+(i===room.me?' · 나':'')),el('strong',money(value)));
    if(latest)row.append(el('small',latest.round+'R 수익 +'+money(latest.earnings[i])));
    rows.append(row);
  });
  strip.append(rows);return strip;
}
function diceTray(el,dieFace,dice,roller,turn){
  const tray=el('div',undefined,'dice-tray');
  tray.style.setProperty('--player-die',seatColors[turn]);
  for(const [title,count,rolled,klass] of [['개인 주사위',dice.own,dice.roll?.own,'personal'],['중립 주사위',dice.neutral,dice.roll?.white,'neutral']]){
    const group=el('section',undefined,'dice-group '+klass);
    group.append(el('h3',(dice.roll?roller+' · ':'내 ')+title+' · '+(rolled?.length??count)+'개'));
    if(rolled?.length){const row=el('div',undefined,'rolled-dice');rolled.forEach(value=>row.append(dieFace(value)));group.append(row);}
    tray.append(group);
  }
  const wallet=el('section',undefined,'dice-group wallet');
  wallet.append(el('h3','내 상금'),el('strong','$'+dice.cash.toLocaleString('en-US')),el('small','지폐 '+dice.bills+'장'));
  tray.append(wallet);return tray;
}
function expedition(el,quest,round){
  const track=el('ol',undefined,'quest-track');track.setAttribute('aria-label','다섯 번의 원정');
  quest.sizes.forEach((size,i)=>{
    const done=quest.outcomes[i],active=done===undefined&&round===i+1;
    const step=el('li',undefined,done===true?'success':done===false?'failure':active?'current':'');
    step.append(el('small',(i+1)+'차'),el('strong',done===true?'성공':done===false?'실패':size+'명'));
    if(active)step.setAttribute('aria-current','step');
    track.append(step);
  });
  return track;
}
export function drawPanel(room,brief,board,{el,button,act,dieFace}){
  const p=room.panel,game=room.game;
  if(Object.hasOwn(additions,game)){developmentTable(room,brief,board,{el,button,act,dieFace});return;}
  if(room.spectating&&game!=='dice'&&!(p.race||p.mine||p.four||p.ring||p.discs)){
    brief.append(el('h2',p.title));p.notes.forEach(line=>brief.append(el('p',line)));
    p.zones.forEach(([title,...lines])=>{const tile=el('article',undefined,'seat zone');tile.append(el('h3',title));lines.forEach(s=>tile.append(el('p',s)));board.append(tile);});return;
  }
  if(p.race||p.mine||p.four){drawNewTable(room,brief,board,{el,button,act});return;}
  if(game==='othello'){
    const d=p.discs,stage=el('div',undefined,'disc-stage'),scores=el('div',undefined,'disc-score');
    room.players.forEach((player,i)=>{
      const tag=el('div');tag.append(el('i',undefined,i?'white-stone':'black-stone'),el('span',player.name+' · '+(i?'백':'흑')),el('b',String(d.counts[i])));scores.append(tag);
    });
    const grid=el('div',undefined,'disc-grid'),moves=new Set(p.options.map(o=>o.key));
    grid.setAttribute('aria-label','오델로 게임판');
    d.board.forEach((value,k)=>{
      const coord='ABCDEFGH'[k%8]+(Math.floor(k/8)+1),legal=moves.has(String(k));
      const cell=button('',()=>act('choose',{choice:String(k),matchId:room.matchId}),'disc-square');cell.disabled ||= !legal;
      cell.setAttribute('aria-label',coord+' · '+(legal?'돌 놓기':value===1?'흑돌':value===2?'백돌':'빈칸'));
      if(value){const disc=el('i',undefined,value===1?'black-stone':'white-stone');if(d.flipped.includes(k))disc.classList.add('flip');cell.append(disc);}
      if(d.last===k)cell.classList.add('last-stone');
      grid.append(cell);
    });
    stage.append(scores,grid);board.append(stage);
    brief.append(el('h2',room.phase==='end'?p.title:room.spectating?'공개 게임판':'내 돌 · '+(room.me?'백':'흑')));
    if(d.skipped!==null)brief.append(el('p',room.players[d.skipped].name+' 님이 놓을 곳이 없어 차례를 넘겼어요.'));
    if(d.last!==null)brief.append(el('p','마지막 수 · '+'ABCDEFGH'[d.last%8]+(Math.floor(d.last/8)+1)+'에서 '+d.flipped.length+'개를 뒤집었어요.'));
    if(room.phase==='end'&&room.me===0)brief.append(button(room.practice?'다시 연습하기':'대기실로',()=>act('reset')));
    return;
  }
  if(game==='auction'&&p.ring){drawRing(room,brief,board,{el,button,act});return;}
  brief.append(el('h2',p.title));
  const notes=[...p.notes];
  if(game==='dice'&&p.earnings)brief.append(casinoEarnings(room,el));
  if(game==='dice'&&p.dice){brief.append(diceTray(el,dieFace,p.dice,room.players[room.turn]?.name,room.turn));notes.splice(0,p.dice.roll?4:2);}
  if(game==='auction'&&p.hand){brief.append(handCards(el,'내 행동 카드',p.hand,'bid'));notes.shift();}
  if(game==='coup'&&p.hand){brief.append(handCards(el,'내 영향력',p.hand,'coup'));notes.shift();}
  if(game==='avalon'&&p.quest){
    brief.append(expedition(el,p.quest,room.round),avalonRole(room,el));notes.shift();
  }
  for(const note of notes)brief.append(el('p',note));
  const choose=(choice,data={})=>act('choose',{choice,matchId:room.matchId,ballot:room.ballot,...data});
  if(p.pick){
    const group=el('fieldset',undefined,'team-pick');group.append(el('legend','원정대원 '+p.pick.count+'명 선택'));
    for(const j of p.pick.players){
      const label=el('label');const box=el('input');box.type='checkbox';box.value=j;
      label.append(box,el('span',room.players[j].name));group.append(label);
    }
    const submit=button('원정대 제안',()=>choose('team',{team:[...group.querySelectorAll('input:checked')].map(x=>Number(x.value))}));
    submit.disabled=true;
    group.addEventListener('change',()=>{submit.disabled=group.querySelectorAll('input:checked').length!==p.pick.count;});
    group.append(submit);brief.append(group);
  }
  const atTable=game==='dice'&&p.dice?.roll||game==='auction'&&p.placement;
  if(!atTable){
    if(p.options.length<=6){for(const o of p.options)brief.append(button(o.label,()=>choose(o.key)));}
    else{
      const row=el('div',undefined,'turn-actions'),label=el('label','행동 선택'),select=el('select');
      select.dataset.choice=p.title;
      for(const o of p.options){const item=el('option',o.label);item.value=o.key;select.append(item);}
      label.append(select);row.append(label,button('확정',()=>choose(select.value)));brief.append(row);
    }
  }
  for(const [index,[title,...rows]] of p.zones.entries()){
    const section=el('article',undefined,'seat zone station');
    const head=el('header');
    if(game==='dice'){
      head.append(piece('casino',index+1,'casino-picture'),dieFace(index+1));
    }
    head.append(el('h3',title));section.append(head);
    if(game==='dice'){
      const stakes=el('div',undefined,'casino-stakes');stakes.setAttribute('aria-label','판돈');
      for(const bill of rows[0].split(' + ')){
        if(bill){
          const note=el('strong',bill);
          note.dataset.value=bill.replace(/[^0-9]/g,'');
          stakes.append(note);
        }
      }
      if(!stakes.children.length)stakes.append(el('span','남은 판돈 없음'));
      const placed=el('div',undefined,'casino-occupancy');
      const counts=p.casinoBoard?.[index];
      if(counts?.some(Boolean)){
        counts.forEach((count,seat)=>{
          if(!count)return;
          const player = room.players[seat];
          placed.append(casinoDice(el, dieFace, index + 1, count, player?.name ?? '중립', player && seatColors[seat]));
        });
      }else placed.textContent=rows[1];
      section.append(stakes,placed);
    }else{
      rows.forEach((text,i)=>section.append(el('p',text,i===0?'station-value':'')));
    }
    if(atTable){
      const options=p.options.filter(o=>game==='dice'?o.key===String(index+1):o.key.split('-')[0]===String(index));
      for(const o of options){
        const label=game==='dice'?'배치':o.key.includes('-')?o.label.split(' · ').at(-1):'칩 놓기';
        const control=button(label,()=>choose(o.key));
        control.setAttribute('aria-label',o.label);
        if(game==='dice'){
          const roll=p.dice.roll, face=index+1;
          const own=roll.own.filter(value=>value===face).length;
          const white=roll.white.filter(value=>value===face).length;
          control.classList.add('place-dice');
          if(white) control.prepend(casinoDice(el,dieFace,face,white,'중립'));
          if(own) control.prepend(casinoDice(el,dieFace,face,own,'내 주사위',seatColors[room.me]));
          control.setAttribute('aria-label',title+' · 내 '+own+'개 · 중립 '+white+'개 배치');
        }
        section.append(control);
      }
    }
    board.append(section);
  }
  if(p.journal?.length){
    const record=el('details',undefined,'session-journal');
    record.append(el('summary','진행 기록 · '+p.journal.length+'건'));
    const list=el('ol');for(const text of [...p.journal].reverse())list.append(el('li',text));
    record.append(list);brief.append(record);
  }
  if(room.phase==='end'&&room.me===0)brief.append(button(room.practice?'다시 연습하기':'대기실로',()=>act('reset')));
}
