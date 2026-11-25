import { strategyGames, startStrategy, strategyView, strategyMove } from '../public/rules/strategy.js';
import { randomInt } from 'node:crypto';
import { begin as beginKraken, view as krakenView } from './game.mjs';

import {classicGame,classicStart,classicMove,classicView} from '../public/rules/classic.js';
import {additions} from '../public/developing.js';
const limits=key=>Object.fromEntries(Object.entries(additions).map(([id,g])=>[id,g[key]]));
export const maximum={...limits('max'),quoridor:4,saboteur:10,connect4:2,kraken:8,auction:6,dice:5,splendor:4,dalmuti:8,werewolf:8,avalon:10,coup:6,othello:2};
export const minimum = {...limits('min'),quoridor:2,saboteur:3,connect4:2, othello:2,avalon:5,coup:2,kraken: 4, auction: 3, dice: 2, splendor: 2, dalmuti: 4, werewolf: 3 };
const money = 25;
const diceRounds = 2;
const lots = [5, 7, 8, 10, 11];
const prizes = [3, 4, 5, 6, 7, 8];

function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function begin(state) {
  if(classicGame(state.game))return classicStart(state);
  if (Object.hasOwn(strategyGames,state.game)) return startStrategy(state);
  if (!state.game || state.game === 'kraken') return beginKraken(state);
  const count = state.players.length;
  Object.assign(state, { phase: 'play', round: 1, scores: Array(count).fill(0), log: [] });
  if (state.game === 'auction') {
    state.lots = shuffled(lots);
    state.cash = Array(count).fill(money);
    state.bids = Array(count).fill(null);
  } else {
    state.turn = randomInt(count);
    startDiceRound(state);
  }
}

function startDiceRound(state) {
  state.left = state.players.map(() => 5);
  state.board = prizes.map(() => state.players.map(() => 0));
  state.prizes = shuffled(prizes);
  state.roll = null;
}

function end(state) {
  state.phase = 'end';
  const highest = Math.max(...state.scores);
  state.winners = state.scores.flatMap((score, index) => score === highest ? [index] : []);
}

function bid(state, index, amount) {
  if (state.bids[index] !== null) return '이미 입찰했습니다.';
  if (!Number.isInteger(amount) || amount < 0 || amount > state.cash[index]) return '잔액 이내의 정수를 입력해 주세요.';
  state.bids[index] = amount;
  if (state.bids.includes(null)) return;
  const highest = Math.max(...state.bids);
  const leaders = state.bids.flatMap((value, i) => value === highest ? [i] : []);
  const lot = state.lots[state.round - 1];
  const winner = highest > 0 && leaders.length === 1 ? leaders[0] : null;
  let paid = 0;
  if (winner !== null) {
    paid = Math.max(1, ...state.bids.filter((_, i) => i !== winner));
    state.cash[winner] -= paid;
    state.scores[winner] += lot - paid;
  }
  state.log.push({ round: state.round, lot, bids: state.bids, winner, paid });
  if (state.round === lots.length) return end(state);
  state.phase = 'intermission';
}

function place(state, index, face) {
  if (!state.roll?.includes(face)) return '굴린 주사위 눈을 골라 주세요.';
  const count = state.roll.filter(value => value === face).length;
  state.board[face - 1][index] += count;
  state.left[index] -= count;
  state.roll = null;
  if (state.left.some(Boolean)) {
    do { state.turn = (state.turn + 1) % state.players.length; }
    while (!state.left[state.turn]);
    return;
  }
  const awards = state.board.map((zone, i) => {
    const high = Math.max(...zone);
    const leaders = zone.flatMap((value, j) => value === high ? [j] : []);
    const winner = high > 0 && leaders.length === 1 ? leaders[0] : null;
    if (winner !== null) state.scores[winner] += state.prizes[i];
    return { face: i + 1, winner, prize: state.prizes[i] };
  });
  state.log.push({ round: state.round, awards });
  if (state.round === diceRounds) return end(state);
  state.phase = 'intermission';
}

export function move(state, index, action, body) {
  if(state.classic)return classicMove(state,index,action,body);
  if (Object.hasOwn(strategyGames,state.game)) return strategyMove(state,index,action,body);
  if (action === 'advance' && state.phase === 'intermission') {
    state.phase = 'play';
    state.round++;
    if (state.game === 'auction') state.bids = state.players.map(() => null);
    else {
      state.turn = (state.turn + 1) % state.players.length;
      startDiceRound(state);
    }
    return;
  }
  if (state.phase !== 'play') return '현재는 행동할 수 없습니다.';
  if (state.game === 'auction') {
    if (action !== 'bid') return '입찰할 금액을 입력해 주세요.';
    return bid(state, index, body.amount);
  }
  if (state.turn !== index) return '현재 차례가 아닙니다.';
  if (action === 'roll' && state.roll === null) {
    state.roll = Array.from({ length: state.left[index] }, () => randomInt(1, 7));
    return;
  }
  if (action === 'place') return place(state, index, body.face);
  return '주사위를 확인해 주세요.';
}

export function view(state, index, code, revision) {
  if(state.classic||state.game==="avalon"||state.game==="coup")return classicView(state,index,code,revision);
  if (Object.hasOwn(strategyGames,state.game)) return strategyView(state,index,code,revision);
  if (!state.game || state.game === 'kraken') return { ...krakenView(state, index, code, revision), game: 'kraken' };
  const { players, bids, ...visible } = state;
  return {
    ...visible, code, revision, me: index,
    submitted: bids?.map(value => value !== null),
    ownBid: bids?.[index],
    players: players.map(({ name }, i) => ({ name, host: i === 0 })),
  };
}
