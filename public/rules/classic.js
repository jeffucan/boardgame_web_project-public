import {stones,fifteen} from './duels.js';
import {announce} from './table-utils.js';
import {startAvalon,avalonPanel,avalonMove} from './avalon.js';
import {startCoup,coupPanel,coupMove} from './coup.js';
import {startCasino,casinoPanel,casinoMove} from './casino.js';
import {startOthello,othelloPanel,othelloMove} from './othello.js';
import {startQuoridor,quoridorPanel,quoridorMove} from './quoridor.js';
import {startMine,minePanel,mineMove} from './saboteur.js';
import {startConnect,connectPanel,connectMove} from './connect4.js';
import {puzzle,yacht} from './puzzles.js';
import {code777,davinci,nothanks} from './deduction.js';
import {bang,halli} from './party.js';
export const newRules={stones,fifteen,hanoi:puzzle,lights:puzzle,yacht,code777,davinci,nothanks,bang,halli};
const games={...newRules,quoridor:[startQuoridor,quoridorPanel,quoridorMove],saboteur:[startMine,minePanel,mineMove],connect4:[startConnect,connectPanel,connectMove],othello:[startOthello,othelloPanel,othelloMove],avalon:[startAvalon,avalonPanel,avalonMove],coup:[startCoup,coupPanel,coupMove],dice:[startCasino,casinoPanel,casinoMove],auction:[startCasino,casinoPanel,casinoMove]};
export const classicGame=g=>Object.hasOwn(games,g);
export function classicStart(s){s.classic=true;games[s.game][0](s);}
export function classicView(s,i,code,revision){
  const {table,players,...state}=s;
  return {...state,code,revision,me:i,players:players.map((p,j)=>({name:p.name,host:j===0})),ballot:table?.ballot,events:table?.events?.slice(),panel:table?games[s.game][1](s,i):undefined};
}
// Only actions that are visible at the table belong in the shared recap.
function tableAction(s,i,key,label){
  const t=s.table;
  switch(s.game){
    case 'bang':case 'coup':return;
    case 'avalon':return key==='team'?'원정대 제안':undefined;
    case 'auction':
      if(t.stage==='행동 카드 놓기')return '테이블 '+(Number(key.split('-')[0])+1)+'에 행동 카드를 뒤집어 놓음';
      return label;
    case 'saboteur':
      if(key.startsWith('gold:'))return '금 보상을 선택함';
      if(key==='next')return '다음 라운드 시작';
      if(key.includes(':map'))return '지도로 목적지를 살펴봄';
      if(key.includes(':discard'))return '카드 한 장을 뒤집어 버림';
      if(key.includes(':dig:'))return '통로 카드 배치';
      return label;
    case 'code777':return key==='clue'?'질문 카드 공개':'자기 숫자 선언';
    case 'davinci':return key.startsWith('draw:')?(key.endsWith('0')?'흑':'백')+' 타일을 뽑음':label;
    case 'halli':return key==='bell'?'종을 침':'과일 카드 뒤집음';
    case 'yacht':return key.startsWith('hold:')?undefined:label;
    default:return label;
  }
}
export function classicMove(s,i,action,b){
  if(s.phase!=='play'||action!=='choose')return '현재 할 수 없는 행동입니다.';
  const p=games[s.game][1](s,i);
  if(b.choice==='team'&&p.pick){
    const team=b.team;
    if(!Array.isArray(team)||team.length!==p.pick.count||new Set(team).size!==team.length||!team.every(j=>p.pick.players.includes(j)))return '원정대원 수를 확인하세요.';
  }else if(!p.options.some(o=>o.key===b.choice))return '현재 가능한 행동을 골라 주세요.';
  const recap=tableAction(s,i,b.choice,p.options.find(o=>o.key===b.choice)?.label);
  const previous=s.table.events?.at(-1)?.id;
  const issue=games[s.game][2](s,i,b.choice,b.team);
  if(!issue&&recap&&previous===s.table.events?.at(-1)?.id){
    let detail;
    if(s.game==='halli'&&b.choice==='bell')detail=s.table.message;
    else if(s.game==='othello'){
      detail=recap+' · '+s.table.flipped.length+'개 뒤집음';
      if(s.table.skipped!==null)detail+=' · '+s.players[s.table.skipped].name+' 차례 건너뜀';
    }else if(s.game==='davinci'&&!b.choice.startsWith('draw:')&&b.choice!=='stop')detail=s.table.message;
    announce(s.table,s.players[i].name,detail||recap);
    s.table.events.at(-1).recap=true;
  }
  return issue;
}

