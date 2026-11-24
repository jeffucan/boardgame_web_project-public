import {begin,reveal,advance,view} from './kraken-rules.js';
const saveKey='kraken-practice-v1';
const names=['선장','소라','해솔','나루','파도'];
const pick=values=>values[Math.floor(Math.random()*values.length)];
function speak(s,i,text){
  s.chat.push({id:crypto.randomUUID(),name:s.players[i].name,text});
  s.chat=s.chat.slice(-60);
}
function fresh(){
  const s={game:'kraken',practice:true,players:names.map(name=>({name,ready:true})),matchId:crypto.randomUUID(),chat:[],revision:0,gameVersion:0};
  begin(s);s.turn=0;
  speak(s,1,'내 카드를 하나 골라 봐. 열린 카드의 주인이 다음 차례야.');
  return s;
}
export function practiceSession(){
  let s;
  try{s=JSON.parse(sessionStorage.getItem(saveKey));}catch{}
  if(!s?.practice||!s.players?.length)s=fresh();
  function save(){sessionStorage.setItem(saveKey,JSON.stringify(s));}
  function snapshot(){const r=view(s,0,'연습방',s.revision);delete r.nextBot;r.game='kraken';return {room:r};}
  function update(game=true){s.revision++;if(game){s.gameVersion++;s.nextBot=Date.now()+1500;}save();return snapshot();}
  function botTurn(){
    const i=s.turn,ownSlots=s.players[0].cards.flatMap((c,k)=>c.open?[]:[k]);
    const candidates=s.players.flatMap((p,j)=>j===i?[]:p.cards.flatMap((c,k)=>c.open?[]:[[j,k]]));
    const [target,slot]=ownSlots.length&&Math.random()<0.7?[0,pick(ownSlots)]:pick(candidates);
    speak(s,i,s.players[target].name+'의 '+(slot+1)+'번 카드를 열어볼게.');
    reveal(s,target,slot);return update();
  }
  save();
  return {request(action,b,revision){
    if(action==='state'){
      if(s.phase==='play'&&s.turn!==0&&!document.getElementById('kraken-intro').open&&Date.now()>=(s.nextBot??0))return botTurn();
      return revision===s.revision?undefined:snapshot();
    }
    if(action==='leave'){sessionStorage.removeItem(saveKey);return {left:true};}
    if(action==='chat'){s.chat.push({id:b.id,name:names[0],text:b.text});s.chat=s.chat.slice(-60);return update(false);}
    if(action==='reset'&&s.phase==='end'){s=fresh();return update();}
    if(action==='advance'&&s.phase==='intermission'){
      advance(s);speak(s,2,'새 손패를 받았어. 이번엔 누구 말을 믿을까?');return update();
    }
    if(action==='reveal'&&s.phase==='play'&&s.turn===0&&b.target!==0&&s.players[b.target]?.cards[b.slot]?.open===false){reveal(s,b.target,b.slot);return update();}
    throw Error('지금 할 수 있는 행동을 선택해 주세요.');
  }};
}
