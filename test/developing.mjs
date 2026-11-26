import assert from 'node:assert/strict';
import {classicStart,classicMove,classicView} from '../public/rules/classic.js';
import {additions} from '../public/developing.js';
import {automaticMove} from '../public/practice-bots.js';
import {spectatorView} from '../lib/spectator.mjs';
import {yachtScores} from '../public/rules/puzzles.js';
assert.equal(yachtScores([6,6,6,6,6])[11],50);assert.equal(yachtScores([1,2,3,4,5])[10],30);
function lightsSolution(board){
  for(let first=0;first<16;first++){
    const b=[...board],moves=[];
    function press(i){moves.push(String(i));for(let j=0;j<16;j++)if(Math.abs(j%4-i%4)+Math.abs((j>>2)-(i>>2))<=1)b[j]=!b[j];}
    for(let x=0;x<4;x++)if(first&(1<<x))press(x);
    for(let j=4;j<16;j++)if(b[j-4])press(j);
    if(!b.some(Boolean))return moves;
  }
  assert.fail('Unsolvable lights board');
}
for(const [game,g] of Object.entries(additions)){
  for(const count of new Set([g.min,g.practice,g.max])){
    assert.match(g.name,/\(개발중\)$/);
    const s={game,players:Array.from({length:count},(_,i)=>({name:'좌석'+i}))};classicStart(s);
    const puzzle=game==='hanoi'?['0:2','0:1','2:1','0:2','1:0','1:2','0:2']:game==='lights'?lightsSolution(s.table.board):null;
    for(let step=0;s.phase==='play'&&step<4000;step++){
      const i=s.turn,room=classicView(s,i,'TEST',step),spectator=spectatorView(s,'TEST',step);
      assert.equal(spectator.panel.options.length,0);
      assert.ok(!Object.hasOwn(room,'table'));
      if(game==='code777')assert.match(room.panel.zones[i][1],/\?/);
      if(game==='bang')assert.ok(!spectator.panel.notes.some(n=>n.includes('내 역할')));
      const move=puzzle?{name:'choose',fields:{choice:puzzle.shift()}}:automaticMove(room);
      assert.ok(move,game+' stalled');assert.equal(classicMove(s,i,move.name,move.fields),undefined);
    }
    assert.equal(s.phase,'end',game+' failed to finish');assert.ok(s.winners.length>0);
  }
  console.log(g.name+' minimum/maximum seats, private views, and finish PASS');
}

const western={game:'bang',players:Array.from({length:7},(_,i)=>({name:'자리'+i}))};
classicStart(western);
const t=western.table;
assert.equal(new Set(t.jobs).size,7);
if(t.jobs.includes(1))assert.equal(t.rifles[t.jobs.indexOf(1)],true);
assert.equal(t.hands[western.turn].length,t.hp[western.turn]+(t.jobs[western.turn]===2?3:2)+(t.jobs[western.turn]===7?2:0));
const watcher=spectatorView(western,'TEST',0).panel.west;
assert.equal(watcher.hand.length,0);
assert.equal(watcher.seats.filter(s=>s.role!==null).length,1);
assert.ok(watcher.seats.every(s=>s.job&&s.max===s.job.life+(s.role==='보안관'?1:0)));
t.jobs=[0,1,2,3,4,5,6];
const doctor=t.jobs.indexOf(3);
western.turn=doctor;t.hands[doctor]=[2];t.hp[doctor]=1;
assert.equal(classicMove(western,doctor,'choose',{choice:'beer'}),undefined);
assert.equal(t.hp[doctor],Math.min(3,t.max[doctor]));
const duelist=t.jobs.indexOf(6),target=(duelist+1)%t.hands.length;
western.turn=duelist;t.shot=0;t.hands[duelist]=[0,0,0];
for(let n=0;n<2;n++){
  assert.equal(classicMove(western,duelist,'choose',{choice:'shoot:'+target}),undefined);
  t.hands[target]=[1];
  assert.equal(classicMove(western,target,'choose',{choice:'miss'}),undefined);
}
assert.ok(classicMove(western,duelist,'choose',{choice:'shoot:'+target}));
console.log('Western jobs, health recovery, second shot and secret roles PASS');
t.jobs=[0,1,2,3,4,5,6];
western.turn=0;t.shot=0;t.hands[0]=[5,0,0,0];
assert.equal(classicMove(western,0,'choose',{choice:'equip:5'}),undefined);
assert.equal(classicView(western,0,'TEST',0).panel.west.seats[0].weapon,5);
t.jobs[0]=7;
for(let n=0;n<3;n++){
  assert.equal(classicMove(western,0,'choose',{choice:'shoot:1'}),undefined);
  t.hands[1]=[1];
  assert.equal(classicMove(western,1,'choose',{choice:'miss'}),undefined);
}
assert.equal(classicView(western,0,'TEST',0).panel.west.cues.filter(c=>c.kind==='play'&&c.value===0&&c.i===0).length,3);
console.log('Volcanic multiple shots and public play cues PASS');
