import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {begin,move,view} from '../lib/arcade.mjs';
const id=()=>randomBytes(4).toString('hex');
const make=(game,n)=>{const s={players:Array.from({length:n},(_,i)=>({name:'P'+i,key:'secret'})),game};begin(s);return s;};
const go=(s,i,choice,team)=>assert.equal(move(s,i,'choose',{choice,team}),undefined);
for(const game of ['dice','auction','coup','avalon']){
 for(const n of ({dice:[2,3,4,5],auction:[3,4,5,6],coup:[2,3,4,5,6],avalon:[5,6,7,8,9,10]})[game]){
  for(let trial=0;trial<8;trial++){
   const s=make(game,n);let steps=0;
   if(game==='dice'){assert.deepEqual(s.table.own,Array(n).fill(8));assert.equal(s.table.white[0],n===2?4:n<=4?2:0);assert.equal(s.table.board.flat().reduce((a,b)=>a+b),n===3?2:0);}
   while(s.phase==='play'&&steps++<2000){
    let acted=false;
    for(let i=0;i<n;i++){
     const v=view(s,i,'abc',1),p=v.panel;
     assert.ok(!v.table&&!v.players.some(p=>p.key));
     if(p.pick){go(s,i,'team',p.pick.players.slice(0,p.pick.count));acted=true;break;}
     if(!p.options.length)continue;
     let o=p.options[Math.floor(Math.random()*p.options.length)];
     if(game==='avalon'&&p.options.some(o=>o.key==='yes'))o=p.options.find(o=>o.key===(trial===0?'no':'yes'));
     go(s,i,o.key);acted=true;break;
    }
    assert.ok(acted,'no move '+game+' '+s.table.stage);
   }
   assert.equal(s.phase,'end',game);assert.ok(s.winners.length>0);
  }
 }
 console.log(game+' all supported counts, private views, start to finish PASS');
}
const d=make('dice',2);
Object.assign(d.table,{own:[1,0],white:[0,0],roll:{own:[6],white:[]},board:[[3,3,2],[2,1,3],[1,0,1],[0,0,0],[0,0,0],[0,0,0]],prizes:[[90000],[70000,40000,20000],[50000],[],[],[]]});d.round=4;d.turn=0;
go(d,0,'6');assert.deepEqual(d.table.scores,[40000,20000]);console.log('Neutral payouts and tie elimination PASS');


