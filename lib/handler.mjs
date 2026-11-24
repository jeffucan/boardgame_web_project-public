import { randomBytes, randomInt, createHash } from 'node:crypto';
import { roomStore } from './store.mjs';
import { reveal, advance } from './game.mjs';
import { begin, view as gameView, minimum, maximum, move } from './arcade.mjs';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const digest = token => createHash('sha256').update(token).digest('hex');
const reply = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});
const error = (message, status = 400) => reply({ error: message }, status);

function view(state, index, code, revision) {
  const result = gameView(state,index,code,revision);
  result.gameVersion = state.gameVersion ?? revision;
  result.players.forEach((player,i) => {player.ready = state.players[i].ready === true;});
  return result;
}

function resetLobby(state, notice) {
  const players = state.players.map(({name,key}) => ({name,key,ready:false}));
  const {game,chat} = state;
  for (const field of Object.keys(state)) delete state[field];
  Object.assign(state,{game,players,chat:chat ?? [],phase:'lobby',notice});
}

const nicknameKey = name => name.normalize('NFKC').replace(/\s+/gu,'').toLowerCase();

export async function handle(request, local = false) {
  if (!['GET', 'POST'].includes(request.method)) return error('지원하지 않는 요청입니다.', 405);
  try {
    const store = roomStore(local);
    const params = new URL(request.url).searchParams;
    let body = {};
    if (request.method === 'POST') {
      const raw = await request.text();
      if (raw.length > 2048) return error('요청이 너무 큽니다.', 413);
      try { body = JSON.parse(raw); } catch { return error('요청을 읽을 수 없습니다.'); }
      if (!body || typeof body !== 'object') return error('잘못된 요청입니다.');
    }
    const action = request.method === 'GET' ? 'state' : body.action;
    const name = typeof body.name === 'string' ? body.name.normalize('NFKC').trim() : '';
    let newToken;
    let player;
    if (action === 'create' || action === 'join') {
      if (!name || [...name].length > 16 || /[\p{Cc}\p{Cf}]/u.test(name)) {
        return error('닉네임은 1~16자로 입력해 주세요.');
      }
      newToken = randomBytes(32).toString('hex');
      player = { name, ready:false, key: digest(newToken) };
    }
    if (action === 'create') {
      const game = body.game ?? 'kraken';
      if (typeof game !== "string" || !Object.hasOwn(minimum, game)) return error('게임을 선택해 주세요.');
      for (let attempt = 0; attempt < 6; attempt++) {
        const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
        const state = { phase: 'lobby', game, players: [player] };
        if (await store.create({ code, revision: 0, state })) {
          return reply({ token: newToken, room: view(state, 0, code, 0) }, 201);
        }
      }
      return error('방 코드를 다시 만들어 주세요.', 503);
    }

    const code = params.get('code') ?? body.code;
    if (typeof code !== 'string' || !/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return error('방 코드 6자를 확인해 주세요.');
    const auth = request.headers.get('Authorization') ?? '';
    const token = /^Bearer ([a-f0-9]{64})$/.exec(auth)?.[1];
    if (action !== 'join' && !token) return error('입장 정보가 필요합니다.', 401);
    const key = token && digest(token);

    const since = params.get('since');
    if (action === 'state' && since !== null && /^\d{1,9}$/.test(since) && await store.unchanged?.(code, since, key)) {
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    }
    for (let attempt = 0; attempt < 10; attempt++) {
      const row = await store.read(code);
      if (!row) return error('방을 찾을 수 없습니다.', 404);
      const { state, revision } = row;
      let index = state.players.findIndex(member => member.key === key);
      if (action === 'join') {
        if (state.phase !== 'lobby') return error('이미 시작한 방입니다.', 409);
        if (state.players.length >= (maximum[state.game] ?? 8)) return error('방이 가득 찼습니다.', 409);
        if (state.players.some(member => nicknameKey(member.name) === nicknameKey(name))) {
          return error('이미 쓰는 닉네임입니다.', 409);
        }
        index = state.players.push(player) - 1;
      } else {
        if (index < 0) return error('입장 정보가 만료되었습니다.', 401);
        if (action === 'state') {
          if (params.get('since') === String(revision)) {
            return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
          }
          return reply({ room: view(state, index, code, revision) });
        }
        const wolfSubmission = state.game === 'werewolf' && state.phase === 'play' &&
          body.match === state.table.match && ((action === 'night' && state.table.stage === 'night') || (action === 'vote' && state.table.stage === 'day'));
        if (['night', 'vote'].includes(action) && !wolfSubmission) return error('제출 단계가 바뀌었습니다.', 409);
        const safeLeave = action === 'leave' && (state.phase === 'lobby' ||
          (body.fromPhase !== 'lobby' && body.matchId && body.matchId === state.matchId));
        const independent = action === 'chat' || action === 'ready' || safeLeave;
        const sameGame = body.gameVersion !== undefined && body.gameVersion === (state.gameVersion ?? revision);
        const sharedBallot = state.game==='avalon' && action==='choose' && body.matchId===state.matchId && body.ballot===state.table?.ballot && ['원정대 투표','원정 수행'].includes(state.table?.stage);
        if (!independent && !sharedBallot && !sameGame && !wolfSubmission && body.revision !== revision && !(state.game === 'auction' && action === 'bid' && body.round === state.round)) return error('방 상태가 바뀌었습니다. 다시 시도해 주세요.', 409);
        if (action === 'leave') {
          const departed = state.players.splice(index,1)[0];
          if (!state.players.length) {
            if (await store.remove(code,revision)) return reply({left:true});
            continue;
          }
          const message = departed.name + ' 님이 방에서 나갔습니다.';
          if (state.phase !== 'lobby') resetLobby(state,message + ' 대기실로 돌아왔습니다.');
          else state.notice = message;
        } else if (action === 'chat') {
          const text = typeof body.text === 'string' ? body.text.trim() : '';
          if (!text || text.length > 240 || /[\p{Cc}]/u.test(text) || typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/.test(body.id)) return error('메시지는 1~240자로 입력하세요.');
          state.chat ??= [];
          if (state.chat.some(m => m.id === body.id && m.name === state.players[index].name)) return reply({room:view(state,index,code,revision)});
          state.chat.push({id:body.id, name:state.players[index].name, text});
          state.chat=state.chat.slice(-60);
        } else if (action === 'ready') {
          if (state.phase !== 'lobby' || typeof body.ready !== 'boolean') return error('대기실에서 준비 상태를 바꿀 수 있습니다.',409);
          state.players[index].ready=body.ready;
        } else if (action === 'start') {
          if (index !== 0 || state.phase !== 'lobby' || state.players.length < minimum[state.game ?? 'kraken']) {
            return error('방장은 최소 인원이 모이면 시작할 수 있습니다.', 409);
          }
          if (!state.players.every(p=>p.ready)) return error('모두 준비를 눌러야 시작할 수 있습니다.',409);
          state.notice='';
          state.matchId=randomBytes(12).toString('hex');
          begin(state);
        } else if (state.game && state.game !== 'kraken' && action !== 'reset') {
          if (action === 'bid' && body.round !== state.round) return error('경매 라운드가 바뀌었습니다.', 409);
          const issue = move(state, index, action, body);
          if (issue) return error(issue, 409);
        } else if (action === 'reveal') {
          const { target, slot } = body;
          if (state.phase !== 'play' || state.turn !== index) return error('현재 차례가 아닙니다.', 409);
          if (!Number.isInteger(target) || target === index || !Number.isInteger(slot) ||
              !state.players[target]?.cards[slot] || state.players[target].cards[slot].open) {
            return error('다른 플레이어의 닫힌 카드를 골라 주세요.');
          }
          reveal(state, target, slot);
        } else if (action === 'advance') {
          if (state.phase !== 'intermission') return error('라운드가 진행 중입니다.', 409);
          advance(state);
        } else if (action === 'reset') {
          if (index !== 0 || state.phase !== 'end') return error('게임 종료 후 방장이 다시 시작할 수 있습니다.', 409);
          resetLobby(state,'다음 게임을 준비해 주세요.');
        } else {
          return error('알 수 없는 요청입니다.');
        }
      }
      state.gameVersion = action === 'chat' ? (state.gameVersion ?? revision) : revision + 1;
      if (await store.update(code, revision, state)) {
        if (action === 'leave') return reply({left:true});
        return reply({ token: newToken, room: view(state, index, code, revision + 1) });
      }
    }
    return error('동시에 상태가 변경되었습니다. 다시 시도해 주세요.', 409);
  } catch (cause) {
    console.error(cause.message);
    return error('방 서버에 접속할 수 없습니다.', 503);
  }
}



