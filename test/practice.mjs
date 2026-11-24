import assert from 'node:assert/strict';
import {practiceSession} from '../public/club-practice.js';
import {automaticMove} from '../public/practice-bots.js';
const memory=new Map();globalThis.sessionStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
let time=0;Date.now=()=>time;
for(const game of ['quoridor','saboteur','connect4','othello','dice','auction','coup','avalon','dalmuti','splendor','werewolf']){
 let longest=0;
 for(let j=0;j<30;j++){
  memory.clear();
  let gameSession=practiceSession(game),room=gameSession.request('state').room,i=0;
  while(room.phase!=='end'&&i++<1200){
   time+=1000;
   const a=automaticMove(room);
   if(a)room=gameSession.request(a.name,a.fields).room;
   else {const update=gameSession.request('state',{},room.revision);assert.ok(update,'stuck '+game);room=update.room;}
   if(i===5){const prev=room.matchId;gameSession=practiceSession(game);room=gameSession.request('state').room;assert.equal(room.matchId,prev);}
  }
  assert.equal(room.phase,'end',game+' timed out');longest=Math.max(longest,i);
  const replay=gameSession.request('reset').room;assert.notEqual(replay.matchId,room.matchId);
  assert.ok(gameSession.request('leave').left);assert.equal(memory.size,0);
 }
 console.log(game+' 30 complete games, reload/replay/leave; max steps='+longest);
}


