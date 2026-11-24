import assert from 'node:assert/strict';
import {classicStart,classicView,classicMove} from '../public/rules/classic.js';
import {spectatorView} from '../lib/spectator.mjs';
const game=(name,n)=>{const s={game:name,players:Array.from({length:n},(_,i)=>({name:'P'+i})),practice:true};classicStart(s);return s;};
const options=(s,i=s.turn)=>classicView(s,i,'test',0).panel.options.map(o=>o.key);
const run=(s,key)=>assert.equal(classicMove(s,s.turn,'choose',{choice:key}),undefined);
const q=game('quoridor',4);
assert.equal(q.table.stock[0],5);q.table.pawns=[40,31,4,44];
assert.ok(options(q).includes('m:22'));
q.table.walls=[['h',4,2]];assert.ok(options(q).includes('m:30'));assert.ok(options(q).includes('m:32'));assert.ok(!options(q).includes('m:22'));
q.table.pawns=[76,36,4,44];q.table.walls=[0,2,4,6].map(x=>['h',x,7]);assert.ok(!options(q).includes('v:7:7'));
assert.ok(!options(q).includes('v:0:7'));assert.ok(!options(q).includes('h:1:7'));
const c=game('connect4',2);for(const k of [0,1,0,1,0,1,0])run(c,String(k));
assert.equal(c.phase,'end');assert.deepEqual(c.winners,[0]);
for(const n of [3,4,5,6,7,8,9,10]){
 const s=game('saboteur',n),t=s.table,T=t.hands[0].length;
 assert.equal(T,n<6?6:n<=7?5:4);assert.equal(t.stock.length+n*T,67);
 t.hands[0][0]='map';run(s,'0:map:0');
 const a=classicView(s,0,'test',1).panel.mine,b=classicView(s,1,'test',1).panel.mine;
 assert.ok(a.goals[0].kind);assert.equal(b.goals[0].kind,null);
 const watch=spectatorView(s,'test',1).panel.mine;assert.equal(watch.goals[0].kind,null);assert.deepEqual(watch.hand,[]);assert.ok(!watch.role);
 t.hands[1][0]='p15';t.blocked[1]=['0'];assert.ok(!options(s,1).some(k=>k.includes(':dig:')));
}
console.log('PASS quoridor jumps/walls/paths, connect four, mine counts and hidden identities/maps');
