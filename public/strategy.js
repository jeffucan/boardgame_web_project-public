import {nobleRequirements} from './rules/strategy.js';
import {piece,portrait} from './club-art.js';
const colors=['다이아몬드','사파이어','에메랄드','루비','줄마노(오닉스)','황금'];
const names=(room,ids)=>ids.map(i=>room.players[i].name).join(', ');
const gems=values=>values.map((v,i)=>v?colors[i]+' '+v:'').filter(Boolean).join(' · ')||'없음';
const ranks=['','달무티','대주교','시종장','남작부인','수녀원장','기사','재봉사','석공','요리사','양치기','광부','농노','광대'];

function gemTokens(el,values,showAll=false){
  const row=el('div',undefined,'gem-tokens');
  values.forEach((amount,c)=>{
    if(!amount&&!showAll)return;
    const token=el('span',undefined,'gem-token gem-'+c);
    token.append(piece('gem',c),el('span',colors[c]),el('b',String(amount)));
    row.append(token);
  });
  if(!row.children.length)row.append(el('span','없음'));
  return row;
}
function rankCard(el,rank,count){
  const card=el('div',undefined,'rank-card');
  card.append(piece('rank',rank),el('b',String(rank)),el('strong',ranks[rank]),el('small',count+'장'));
  return card;
}
let draftTurn='',picked=new Set();
function dalmutiHand(room,{el,button,act}){
  const {hand,pile}=room.table;
  const myTurn=room.phase==='play'&&room.turn===room.me;
  const key=JSON.stringify([room.code,room.matchId,room.me,room.gameVersion,room.turn,room.table.deal]);
  if(draftTurn!==key){draftTurn=key;picked=new Set();}
  const section=el('section',undefined,'rank-hand playable-hand');
  section.append(el('h3','내 손패 · '+room.table.sizes[room.me]+'장'));
  const row=el('div',undefined,'rank-row');
  const bar=el('div',undefined,'hand-controls');
  const hint=el('span');hint.setAttribute('role','status');
  const cards=[];
  section.classList.toggle('my-turn',myTurn);
  let play=null;
  const submit=button('내기',()=>{if(play)act('playCards',play);});
  const busy=submit.disabled;
  hand.forEach((count,rank)=>{
    for(let copy=0;copy<count;copy++){
      const id=rank+'-'+copy;
      const card=button('',()=>{
        if(picked.has(id))picked.delete(id);else picked.add(id);
        update();
      },'rank-card hand-card');
      card.dataset.rank=rank;card.setAttribute('aria-label',rank+' '+ranks[rank]+' · '+(copy+1)+'번째 카드');
      card.append(piece('rank',rank),el('b',String(rank)),el('strong',ranks[rank]));
      cards.push({rank,id,card});row.append(card);
    }
  });
  function update(){
    const selected=cards.filter(c=>picked.has(c.id));
    const groups=new Set(selected.filter(c=>c.rank!==13).map(c=>c.rank));
    const main=groups.values().next().value;
    const wild=selected.filter(c=>c.rank===13).length;
    const total=selected.length;
    const rank=main??13;
    let reason='';
    if(groups.size>1)reason='광대를 빼고 같은 숫자끼리 골라 주세요.';
    else if(pile&&main&&rank>=pile.rank)reason='바닥의 '+pile.rank+'보다 낮은 숫자를 골라 주세요.';
    else if(pile&&total>pile.count)reason=(total-pile.count)+'장을 빼야 해요. 바닥에는 '+pile.count+'장이 있어요.';
    else if(pile&&total&&!main&&total===pile.count)reason='광대만 내면 13이에요. '+pile.rank+'보다 낮은 숫자 카드를 넣어 주세요.';
    else if(pile&&total&&total<pile.count)reason=(pile.count-total)+'장 더 골라야 해요. 바닥에는 '+pile.count+'장이 있어요.';
    play=total&&!reason?{rank,count:main?total-wild:wild,jokers:main?wild:0}:null;
    for(const {card,id} of cards){
      card.disabled=busy||!myTurn;
      card.setAttribute('aria-pressed',String(picked.has(id)));
    }
    hint.textContent=reason?'지금은 못 내요. '+reason:total?[main&&ranks[main]+' '+(total-wild)+'장',wild&&'광대 '+wild+'장'].filter(Boolean).join(' + ')
      :pile?pile.rank+'보다 낮은 숫자 · '+pile.count+'장 고르기':'낼 카드를 누르세요';
    if(!total&&pile&&!hand.some((n,i)=>n&&i>0&&i<pile.rank&&n+hand[13]>=pile.count))hint.textContent='낼 수 있는 조합이 없어요. 패스하세요.';
    bar.classList.toggle('invalid-pick',Boolean(reason));
    submit.textContent=total?total+'장 내기':'내기';submit.disabled=busy||!myTurn||!play;
  }
  update();section.append(row);
  if(myTurn){
    bar.append(hint,submit);if(pile)bar.append(button('패스',()=>act('pass'),'quiet'));
    section.append(bar);
  }
  return section;
}
export function drawStrategy(room, brief, board, {el,button,act}) {
  const t=room.table, me=room.me;
  const finished=room.phase==='end';
  const myTurn=room.turn===me&&!finished;
  const person=i=>room.players[i].name;
  const note=text=>brief.append(el('p',text));
  function options(title,items,submit) {
    if(!items.length) return;
    const row=el('div',undefined,'turn-actions');
    const label=el('label',title);
    const select=el('select');
    select.dataset.choice=title;
    items.forEach(([value,text])=>{
      const option=el('option',text);option.value=JSON.stringify(value);select.append(option);
    });
    label.append(select);
    row.append(label,button('확정',()=>submit(JSON.parse(select.value))));
    brief.append(row);
  }
  brief.append(el('h2',finished?(room.winners.length?names(room,room.winners)+' 승리':'마을 패배')
    :room.game==='werewolf'?(t.stage==='night'?'밤 · 비밀 행동':'아침 · 토론과 투표')
    :myTurn?'내 차례':person(room.turn)+' 님 차례'));
  if(room.game==='splendor') {
    const h=t.holdings[me];
    const treasury=el('div',undefined,'treasury');
    for(const [title,values,showAll] of [['내 보석 토큰',h.tokens,true],['은행',t.bank,true],['개발 카드 보너스',h.bonus,false]]){
      const group=el('section');group.append(el('h3',title),gemTokens(el,values,showAll));treasury.append(group);
    }
    brief.append(treasury);
    const patrons=el('section',undefined,'noble-market');
    patrons.dataset.tier='nobles';
    patrons.append(el('h3','귀족 타일'));
    const nobleTiles=el('div',undefined,'noble-tiles');
    for(const id of t.nobles){
      const tile=el('article',undefined,'noble-tile');
      const art=el('img');Object.assign(art,{src:'/pieces/noble.webp',alt:'',width:144,height:144});
      const need=nobleRequirements(id,t.nobleEdition);
      art.style.setProperty('--patron-tone',String(id*27)+'deg');
      tile.append(art,el('strong','위신 3점'),gemTokens(el,need));
      tile.setAttribute('aria-label','위신 3점 · '+need.flatMap((v,c)=>v?[colors[c]+' '+v+'장']:[]).join(', '));
      nobleTiles.append(tile);
    }
    if(!t.nobles.length)nobleTiles.append(el('p','모든 귀족이 방문했어요.'));
    patrons.append(nobleTiles);board.append(patrons);
    if(t.closing&&!finished) note('15점 달성! 모두 같은 횟수의 차례를 마치면 정산합니다.');
    if(myTurn&&t.discard) {
      options('10개가 될 때까지 반납',h.tokens.flatMap((v,c)=>v?[[c,colors[c]]]:[]),color=>act('discard',{color}));
    } else if(myTurn) {
      const available=[0,1,2,3,4].filter(c=>t.bank[c]>0);
      const take=[];
      for(let mask=1;mask<32;mask++){
        const picks=available.filter(c=>(mask & (1<<c)));
        if(picks.reduce((bits,c)=>bits+(1<<c),0)===mask && picks.length===Math.min(3,available.length)) take.push(picks);
      }
      available.forEach(c=>{if(t.bank[c]>=4)take.push([c,c]);});
      options('보석 가져오기',take.map(p=>[p,p.map(c=>colors[c]).join(' + ')]),colors=>act('take',{colors}));
      brief.append(button('차례 넘기기',()=>act('pass'),'quiet'));
    }
    if(myTurn&&!t.discard&&h.reserved.length<3){
      const piles=el('div',undefined,'turn-actions');
      for(const [tier,count] of (t.deckCounts??[]).entries()){
        if(count)piles.append(button((tier+1)+'단계 더미 예약 · '+count+'장',()=>act('reserveDeck',{tier}),'quiet'));
      }
      if(piles.childElementCount)brief.append(piles);
    }
    function card(item,slot,personal) {
      if(!item) return;
      const tile=el('article',undefined,'seat zone');
      tile.dataset.tier=personal?'hand':String(Math.floor(slot/4));
      tile.classList.add('development','gem-'+item.color);
      const face=el('div',undefined,'development-head');
      face.append(piece('gem',item.color),el('span',personal?'예약 카드':(1+Math.floor(slot/4))+'단계'),el('strong',item.points+'점'));
      const art=el('img',undefined,'development-illustration');
      Object.assign(art,{src:'/pieces/market-'+item.color+'.webp',alt:'',width:384,height:240,decoding:'async'});
      tile.append(art,face,el('h3',colors[item.color]+' 보너스'),el('small','구매 비용'),gemTokens(el,item.cost));
      if(myTurn&&!t.discard) {
        const deficit=item.cost.reduce((acc,v,c)=>acc+Math.max(0,v-h.bonus[c]-h.tokens[c]),0);
        const buy=button('구매',()=>act('buy',{slot,personal}));buy.disabled ||= deficit>h.tokens[5];
        tile.append(buy);
        if(!personal&&h.reserved.length<3)tile.append(button('예약',()=>act('reserve',{slot}),'quiet'));
      }
      board.append(tile);
    }
    h.reserved.forEach((v,j)=>card(v,j,true));t.market.forEach((v,j)=>card(v,j,false));
    const ledger=el('details',undefined,'session-journal');ledger.append(el('summary','플레이어별 보유 현황'));
    t.holdings.forEach((p,j)=>ledger.append(el('p',person(j)+' · '+p.points+' 위신 점수 · 할인 '+gems(p.bonus)+' · 보석 '+gems(p.tokens)+' · 예약 '+p.reserved.length+'장 · 귀족 '+(t.patrons?.[j]?.length??0)+'명')));brief.append(ledger);
  } else if(room.game==='dalmuti') {
    note(t.deal+'번째 분배 · 좌석 순서 '+names(room,t.seats));
    if(t.deal>1){
      const rank=t.seats.indexOf(me),last=t.seats.length-1;
      note('내 계급 · '+(rank===0?'달무티':rank===1?'총리대신':rank===last?'농노':rank===last-1?'소작농':'상인'));
    }
    if(t.tax)note(t.tax);
    const pile=el('section',undefined,'trick-pile');
    if(t.pile)pile.append(rankCard(el,t.pile.rank,t.pile.count),el('p',person(t.lead)+' 님이 낸 카드'));
    else pile.append(el('strong','빈 테이블'),el('p','같은 숫자의 카드를 모아 첫 패를 내세요.'));
    brief.append(pile);
    brief.append(dalmutiHand(room,{el,button,act}));
    if(t.order.length)note('나간 순서 · '+names(room,t.order));
    if(t.passed.length)note('이번 판 패스 · '+names(room,t.passed));
    t.sizes.forEach((v,i)=>{const seat=el('article',undefined,'seat zone rank-seat');seat.append(el('h3',person(i)),el('strong','남은 패 '+v+'장'));board.append(seat);});
  } else {
    const night=t.stage==='night'&&!finished;
    brief.classList.add(night?'wolf-night':'wolf-day');
    const identity=el('section',undefined,'wolf-identity');
    const icon=portrait('wolf',t.role);if(icon)identity.append(icon);
    const copy=el('div');copy.append(el('small','처음 받은 내 역할'),el('h3',t.role));identity.append(copy);brief.append(identity);
    if(t.note)note('나만의 밤 기록 · '+t.note);
    const others=room.players.flatMap((p,i)=>i===me?[]:[[i,p.name]]);
    const send=(action,data)=>act(action,{...data,match:t.match});
    if(finished) {
      note('최종 탈락 · '+(names(room,t.out)||'없음'));
      t.roles.forEach((r,i)=>note(person(i)+' · '+r+' · '+person(t.votes[i])+'에게 투표'));

    } else if(t.submitted) note('제출했습니다. 모두 선택하면 사회자가 다음 단계로 넘어갑니다.');
    else if(t.stage==='night'){
      const choices=[[[],'행동 없이 잠들기']];
      if(['예언자','강도'].includes(t.role))others.forEach(([i,name])=>choices.push([[i],name+(t.role==='예언자'?'의 역할 보기':'와 교환')]));
      if(t.role==='예언자')for(const [a,b] of [[0,1],[0,2],[1,2]])choices.push([[room.players.length+a,room.players.length+b],'중앙 '+(a+1)+'번과 '+(b+1)+'번 보기']);
      if(t.role==='말썽쟁이')others.forEach(([i,name])=>others.filter(([j])=>j>i).forEach(([j,other])=>choices.push([[i,j],name+' ↔ '+other])));
      if(choices.length===1)brief.append(button('밤 준비 완료',()=>send('night',{targets:[]})));
      else options('비밀 행동',[...choices.slice(1),choices[0]],targets=>send('night',{targets}));
    } else {
      note('밤의 단서를 이야기하세요. 토론을 마치면 각자 의심하는 한 명에게 투표하세요.');
      options('비밀 투표',others,target=>send('vote',{target}));
    }
  }
  if(room.game==='werewolf'){
    for(let i=0;i<3;i++){
      const card=el('article',undefined,'seat zone village-card');
      card.append(el('small','중앙 카드 '+(i+1)));
      if(finished){const icon=portrait('wolf',t.center[i]);if(icon)card.append(icon);}
      card.append(el('strong',finished?t.center[i]:'뒷면'));board.append(card);
    }
  }
  if(finished&&me===0&&room.game==='dalmuti')brief.append(button('계급전 한 판 더',()=>act('dealAgain')));
  if(finished&&me===0)brief.append(button(room.practice?'다시 연습하기':'대기실로',()=>act('reset')));
}
