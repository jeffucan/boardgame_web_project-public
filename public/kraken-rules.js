import {randomInt} from './rules/random.js';
export const labels = { signal: '신호', noise: '교란', empty: '잡음' };
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function begin(state) {
  const count = state.players.length;
  const mafia = {4:1, 5:2, 6:2, 7:3, 8:3}[count];
  const roleCount = count + (count % 2);
  const roles = shuffle([...Array(mafia).fill('shadow'), ...Array(roleCount - mafia).fill('crew')]);
  state.players.forEach((player, i) => { player.role = roles[i]; });
  Object.assign(state, {
    phase: 'play', round: 1, turn: randomInt(count), moves: 0,
    signal: 0, noise: 0, krakenEdition: 2, goal: count, winner: null, log: [],
  });
  distribute(state, [...Array(count).fill('signal'), 'noise', ...Array(count * 4 - 1).fill('empty')]);
}

function distribute(state, kinds) {
  const deck = shuffle(kinds);
  const size = deck.length / state.players.length;
  state.players.forEach((player, index) => {
    player.cards = deck.slice(index * size, (index + 1) * size).map(kind => ({kind, open:false}));
  });
}

function deal(state) {
  const count = state.players.length;
  const deck = shuffle([
    ...Array(Math.ceil(count / 2)).fill('signal'),
    ...Array(Math.floor(count / 2)).fill('noise'),
    ...Array(2 * count).fill('empty'),
  ]);
  state.players.forEach((player, i) => {
    player.cards = deck.slice(i * 3, i * 3 + 3).map(kind => ({ kind, open: false }));
  });
}

export function reveal(state, target, slot) {
  const player = state.players[target];
  const card = player.cards[slot];
  card.open = true;
  if (card.kind !== 'empty') state[card.kind]++;
  state.log.push({
    round: state.round, who: state.players[state.turn].name,
    target: player.name, slot: slot + 1, kind: card.kind,
  });
  state.moves++;
  const currentRules = state.krakenEdition === 2;
  state.turn = currentRules ? target : (state.turn + 1) % state.players.length;
  if (state.signal >= state.goal) state.winner = 'crew';
  else if (state.noise >= (currentRules ? 1 : 2) || (state.round === (currentRules ? 4 : 3) && state.moves === state.players.length)) state.winner = 'shadow';
  if (state.winner) state.phase = 'end';
  else if (state.moves === state.players.length) {
    state.phase = 'intermission';
  }
}

export function advance(state) {
  state.round++;
  state.moves = 0;
  state.phase = 'play';
  if (state.krakenEdition === 2) {
    const remaining = state.players.flatMap(p => p.cards.filter(card => !card.open).map(card => card.kind));
    distribute(state, remaining);
  } else deal(state); // Complete matches begun before the five-card update.
}

export function view(state, index, code, revision) {
  const { players, ...publicState } = state;
  const own = players[index];
  return {
    ...publicState, code, revision, me: index, role: own.role,
    hand: own.cards?.filter(card => !card.open).map(card => card.kind).sort(),
    players: players.map((player, i) => ({
      name: player.name,
      host: i === 0,
      role: state.phase === 'end' ? player.role : undefined,
      cards: player.cards?.map(card => card.open ? card.kind : null),
    })),
  };
}
