import assert from 'node:assert/strict';
import {roomStore} from '../lib/store.mjs';
import {handle} from '../lib/handler.mjs';
assert.ok(!process.env.SUPABASE_URL&&!process.env.SUPABASE_SECRET_KEY,'Run this test with the in-memory store');
async function post(action,body={},token){
  const r=await handle(new Request('http://local/api/room',{method:'POST',headers:token?{Authorization:'Bearer '+token}:{},body:JSON.stringify({action,...body})}),true);
  return {status:r.status,...await r.json()};
}
async function listing(){return (await (await handle(new Request('http://local/api/room?list=public'),true)).json()).rooms;}
const old='ABC234';
await roomStore(true).create({code:old,state:{game:'connect4',phase:'lobby',players:[{name:'기존 방장',key:'old'}]},revision:0});
assert.deepEqual(await listing(),[]);
assert.equal((await post('join',{code:old,name:'친구',entry:'code'})).room.me,1);
const host=await post('create',{game:'connect4',visibility:'public',name:'방장'}),code=host.room.code;
assert.deepEqual(await listing(),[{game:'connect4',code,people:1,max:2}]);
const race=await Promise.all(Array.from({length:8},(_,i)=>post('join',{code,name:'친구'+i,entry:i%2?'invite':'public'})));
assert.equal(race.filter(r=>r.status===200).length,1);
assert.ok(race.filter(r=>r.status!==200).every(r=>r.status===409&&r.error.includes('가득')));
assert.deepEqual(await listing(),[]);
assert.equal((await post('join',{code,name:'관전자'})).room.spectating,true);
const priv=await post('create',{game:'othello',name:'방장'});assert.equal((await post('join',{code:priv.room.code,name:'손님',entry:'public'})).status,404);
assert.deepEqual(await listing(),[]);
console.log('Legacy private rooms, strict concurrent admission, full/private directory, and code spectators PASS');

