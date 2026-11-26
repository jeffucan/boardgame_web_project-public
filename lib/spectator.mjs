import {panel} from '../public/rules/table-utils.js';
import {quoridorPanel} from '../public/rules/quoridor.js';
import {connectPanel} from '../public/rules/connect4.js';
import {othelloPanel} from '../public/rules/othello.js';
import {casinoPanel} from '../public/rules/casino.js';

import {newRules} from '../public/rules/classic.js';
const publicBoards={quoridor:quoridorPanel,connect4:connectPanel,othello:othelloPanel};
export function spectatorView(s,code,revision){
  const {game,phase,turn,round,matchId,chat,notice}=s,t=s.table,end=phase==='end';
  const players=s.players.map((p,i)=>({name:p.name,host:i===0,ready:p.ready===true}));
  const r={code,revision,game,phase,round,turn,matchId,chat,notice,winners:end?s.winners:undefined,players,me:-1,spectating:true};
  if(phase==='lobby')return r;
  if(game==='kraken'){
    Object.assign(r,{log:s.log??[],signal:s.signal,goal:s.goal,winner:s.winner,krakenEdition:s.krakenEdition});
    players.forEach((p,i)=>{p.cards=s.players[i].cards.map(c=>c.open?c.kind:null);if(end)p.role=s.players[i].role;});
    return r;
  }
  r.classic=true;
  const names=ids=>ids.map(i=>players[i].name).join(', ');
  let p=panel(end?(s.winners?.length?names(s.winners)+' 승리':'게임 종료'):t?.stage||'공개 테이블');
  if(Object.hasOwn(newRules,game))p=newRules[game][1](s,-1);
  else if(publicBoards[game])p=publicBoards[game](s,-1);
  else if(game==='auction'&&t){const v=casinoPanel(s,-1);Object.assign(p,{ring:v.ring,hand:[],journal:v.journal});}
  else if(game==='saboteur'){
    const shown=t.stage!=='dig'||end;
    p.mine={board:t.board,goals:['8,-2','8,0','8,2'].map((k,i)=>({k,open:t.open.includes(i),kind:t.open.includes(i)||shown?(t.secrets[i]==='gold'?'금':'돌'):null})),
      hand:[],stage:t.stage,blocked:t.blocked,roles:shown?t.roles:null,deck:t.stock.length,scores:end?t.scores:null,recent:t.recent??[]};
  }else if(game==='dice'&&t){const table=casinoPanel(s,0);p.zones=table.zones;p.earnings=table.earnings;p.casinoBoard=t.board;if(t.roll)p.notes.push('개인 주사위 · '+t.roll.own.join(' '),'중립 주사위 · '+t.roll.white.join(' '));}
  else if(game==='coup')players.forEach((v,i)=>p.zones.push([v.name,t.cash[i]+'코인 · 영향력 '+t.hands[i].length+'장','공개 카드 · '+(t.lost[i].join(', ')||'없음')]));
  else if(game==='avalon'){p.notes.push('원정대장 · '+players[t.leader].name,'원정대 · '+(names(t.team)||'구성 중'));t.outcomes.forEach((v,i)=>p.zones.push([(i+1)+'차 원정',v?'성공':'실패']));}
  else if(game==='dalmuti'){
    p.notes.push('바닥에 놓인 패 · '+(t.pile?t.pile.rank+'번 '+t.pile.count+'장':'첫 패 대기'));
    players.forEach((v,i)=>p.zones.push([v.name,'남은 패 '+t.hands[i].reduce((a,b)=>a+b,0)+'장'+(t.passed.includes(i)?' · 패스':'')]));
  }else if(game==='splendor'){
    const gems=['다이아몬드','사파이어','에메랄드','루비','줄마노','황금'];
    players.forEach((v,i)=>p.notes.push(v.name+' · '+t.holdings[i].points+'점'));
    t.market.forEach((c,i)=>{if(c)p.zones.push([(Math.floor(i/4)+1)+'단계 · '+gems[c.color],c.points+'점',c.cost.flatMap((v,j)=>v?[gems[j]+' '+v]:[]).join(' · ')]);});
  }else if(game==='werewolf'){
    p.title=end?'투표 결과':t.stage==='night'?'밤 · 비밀 행동':'아침 · 토론과 투표';
    if(end)players.forEach((v,i)=>p.zones.push([v.name,t.roles[i],players[t.votes[i]].name+'에게 투표']));
    else p.notes.push('제출 '+(t.stage==='night'?t.commands:t.votes).filter(v=>v!==null).length+' / '+players.length+'명');
  }
  r.panel=p;r.events=t?.events;return r;
}
