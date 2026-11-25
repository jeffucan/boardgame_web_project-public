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
export const newRules={hanoi:puzzle,lights:puzzle,yacht,code777,davinci,nothanks,bang,halli};
const games={...newRules,quoridor:[startQuoridor,quoridorPanel,quoridorMove],saboteur:[startMine,minePanel,mineMove],connect4:[startConnect,connectPanel,connectMove],othello:[startOthello,othelloPanel,othelloMove],avalon:[startAvalon,avalonPanel,avalonMove],coup:[startCoup,coupPanel,coupMove],dice:[startCasino,casinoPanel,casinoMove],auction:[startCasino,casinoPanel,casinoMove]};
export const classicGame=g=>Object.hasOwn(games,g);
export function classicStart(s){s.classic=true;games[s.game][0](s);}
export function classicView(s,i,code,revision){
  const {table,players,...state}=s;
  return {...state,code,revision,me:i,players:players.map((p,j)=>({name:p.name,host:j===0})),ballot:table?.ballot,events:table?.events?.slice(),panel:table?games[s.game][1](s,i):undefined};
}
export function classicMove(s,i,action,b){
  if(s.phase!=='play'||action!=='choose')return '현재 할 수 없는 행동입니다.';
  const p=games[s.game][1](s,i);
  if(b.choice==='team'&&p.pick){
    const team=b.team;
    if(!Array.isArray(team)||team.length!==p.pick.count||new Set(team).size!==team.length||!team.every(j=>p.pick.players.includes(j)))return '원정대원 수를 확인하세요.';
  }else if(!p.options.some(o=>o.key===b.choice))return '현재 가능한 행동을 골라 주세요.';
  return games[s.game][2](s,i,b.choice,b.team);
}

