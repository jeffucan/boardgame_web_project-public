import {randomInt} from './random.js';
export const seats=n=>Array.from({length:n},(_,i)=>i);
export function shuffle(values){
  const result=[...values];
  for(let i=result.length-1;i>0;i--){const j=randomInt(i+1);[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
export const die=()=>1+randomInt(6);
export const first=n=>randomInt(n);
export const option=(key,label)=>({key:String(key),label});
export const panel=(title,notes=[])=>({title,notes,zones:[],options:[]});
export function announce(t,title,caption,lines=[]){
  t.events??=[];
  const id=(t.events.at(-1)?.id??0)+1;
  t.events.push({id,title,caption,lines});
  if(t.events.length>30)t.events.shift();
}
export function finish(s,winners){s.phase='end';s.winners=winners;s.turn=null;}
export const name=(s,i)=>s.players[i].name;
export function result(s,p){
  if(s.phase==='end'){p.title=s.winners.map(i=>name(s,i)).join(', ')+' 승리';p.options=[];}
  return p;
}


