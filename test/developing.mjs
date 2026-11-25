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

