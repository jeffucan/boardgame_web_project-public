import {hasFifteen} from './rules/duels.js';
import {dropAt,lineAt} from './rules/connect4.js';
const pick=items=>items[Math.floor(Math.random()*items.length)];
const action=(name,fields={})=>({name,fields});
function classic(room){
  const p=room.panel;
  if(p.pick){
    const candidates=[room.me,...p.pick.players.filter(i=>i!==room.me)];
    const team=[candidates.shift()];
    while(team.length<p.pick.count)team.push(candidates.splice(Math.floor(Math.random()*candidates.length),1)[0]);
    return action('choose',{choice:'team',team});
  }
  let options=p.options;
  if(!options.length)return null;
  if(room.game==='halli'){
    const five=[0,1,2,3].some(f=>p.fruit.reduce((n,c)=>n+(c?.f===f?c.n:0),0)===5);
    options=options.filter(o=>o.key===(five?'bell':'flip'));
    if(!options.length)return null;
  }
  if(room.game==='bang'){
    const best=['respond:','barrel','last-beer','hit','buy:','beer','coach','rifle','equip:','jail:','dynamite:','duel:','play:','steal:','remove:','shoot:','end','discard:'].find(prefix=>options.some(o=>o.key.startsWith(prefix)));
    options=options.filter(o=>o.key.startsWith(best));
  }
  if(room.game==='code777'){
    // Compare each possible rack against what each respondent said they saw.
    const guesses=options.filter(o=>o.key.startsWith('guess:')).filter(o=>{
      const candidate=o.key.slice(6);
      return p.notes.every(note=>{const m=note.match(/^(.*)에게 보이는 (\d)은 (\d+)개$/);if(!m||m[1]===room.players[room.me].name)return true;
        const others=p.zones.filter(([who],j)=>j!==room.me&&who!==m[1]).map(zone=>zone[1]).join('');
        return [...candidate+others].filter(n=>n===m[2]).length===Number(m[3]);
      });
    });
    options=guesses.length===1||guesses.length&&p.notes.length>=room.players.length*2&&Math.random()<.25?guesses:options.filter(o=>o.key==='clue');
  }
  if(room.game==='yacht'){
    const scoring=options.filter(o=>o.key.startsWith('score:')).sort((a,b)=>parseInt(b.label.split(' · ')[1])-parseInt(a.label.split(' · ')[1]));
    options=scoring[0]&&Number.parseInt(scoring[0].label.split(' · ')[1])>=12?[scoring[0]]:[options.find(o=>o.key==='roll')??scoring[0]];
  }
  if(room.game==='stones'){
    const winning=options.find(o=>{
      const [i,n]=o.key.split(':').map(Number);
      return p.stones.reduce((xor,count,j)=>xor^((count-(j===i?n:0))%4),0)===0;
    });
    if(winning)return action('choose',{choice:winning.key});
  }
  if(room.game==='fifteen'){
    for(const row of [p.fifteen[room.me],p.fifteen[1-room.me]]){
      const move=options.find(o=>hasFifteen([...row,Number(o.key)]));
      if(move)return action('choose',{choice:move.key});
    }
  }
  if(room.game==='connect4'){
    const cells=p.four.cells;
    for(const stone of [room.me+1,2-room.me]){
      const win=options.find(o=>lineAt(cells,dropAt(cells,Number(o.key)),stone).length);
      if(win)return action('choose',{choice:win.key});
    }
  }
  if(room.game==='quoridor'){
    const moves=options.filter(o=>o.distance!==undefined),walls=options.filter(o=>o.distance===undefined);
    if(walls.length&&(!moves.length||Math.random()<.1))options=walls;
    else options=moves.filter(o=>o.distance===Math.min(...moves.map(m=>m.distance)));
  }
  if(room.game==='saboteur'){
    const m=p.mine;
    const score=o=>{
      const [slot,type,a,b]=o.key.split(':'),c=m.hand[slot];
      if(slot==='gold')return Number(type)*10;
      if(type==='dig'){
        const [x,y]=b.split(',').map(Number);
        const target=m.goals.filter(g=>g.kind!=='돌'&&(!m.goals.some(v=>v.kind==='금')||g.kind==='금'));
        const distance=Math.min(...target.map(g=>Math.abs(8-x)+Math.abs(Number(g.k.split(',')[1])-y)));
        if(m.role==='방해꾼')return c[0]==='d'?65-distance:2;
        return c[0]==='d'?0:65-distance+(Number(a)&2?1:0);
      }
      if(type==='tool'&&a===String(room.me)&&c[0]==='r')return 90;
      if(type==='map'&&!m.goals[a].kind)return 63;
      if(type==='fall'&&m.role==='방해꾼')return 55;
      if(type==='tool'&&c[0]==='b'&&a!==String(room.me)&&m.role==='방해꾼')return 60;
      if(type==='discard')return 15;
      return 5;
    };
    const values=options.map(score),best=Math.max(...values);options=options.filter((_,i)=>values[i]===best);
  }
  if(room.game==='othello'){
    const corners=[0,7,56,63],available=options.filter(o=>corners.includes(Number(o.key)));
    if(available.length)options=available;
  }
  if(room.game==='coup'){
    const coup=options.filter(o=>o.key.startsWith('coup-'));
    if(coup.length)options=coup;
    else if(options.some(o=>o.key==='tax')&&Math.random()<.65)options=options.filter(o=>o.key==='tax');
    else if(options.some(o=>o.key==='pass')&&Math.random()<.76)options=options.filter(o=>o.key==='pass');
  }
  if(room.game==='avalon'&&options.some(o=>o.key==='yes')&&Math.random()<.8)options=options.filter(o=>o.key==='yes');
  if(room.game==='avalon'&&options.some(o=>o.key==='fail')&&Math.random()<.7)options=options.filter(o=>o.key==='fail');
  if(room.game==='dice'&&p.dice?.roll){
    const dice=[...p.dice.roll.own,...p.dice.roll.white];
    const ranked=options.map(o=>({o,count:dice.filter(d=>String(d)===o.key).length}));
    options=ranked.filter(x=>x.count===Math.max(...ranked.map(y=>y.count))).map(x=>x.o);
  }
  return action('choose',{choice:pick(options).key});
}
function dalmuti(t){
  for(let rank=13;rank>=1;rank--){
    const held=t.hand[rank];
    if(!held||(t.pile&&rank>=t.pile.rank))continue;
    const count=t.pile?Math.min(held,t.pile.count):held;
    const jokers=t.pile?t.pile.count-count:0;
    if(jokers>(rank===13?0:t.hand[13]))continue;
    return action('playCards',{rank,count,jokers});
  }
  return action('pass');
}
function splendor(t,i){
  const h=t.holdings[i],colors=[0,1,2,3,4];
  const candidates=t.market.flatMap((c,slot)=>c?[{c,slot,personal:false}]:[])
    .concat(h.reserved.map((c,slot)=>({c,slot,personal:true})));
  const cards=candidates.map(card=>{
    const need=card.c.cost.map((cost,j)=>Math.max(0,cost-h.bonus[j]-h.tokens[j]));
    return {...card,need,missing:Math.max(0,need.reduce((sum,n)=>sum+n,0)-h.tokens[5])};
  }).sort((a,b)=>a.missing-b.missing||b.c.points-a.c.points);
  const target=cards[0];
  if(t.discard){
    const surplus=j=>h.tokens[j]-Math.max(0,(target?.c.cost[j]??0)-h.bonus[j]);
    const owned=colors.filter(c=>h.tokens[c]).sort((a,b)=>surplus(b)-surplus(a));
    return action('discard',{color:owned[0]??5});
  }
  if(target&&!target.missing)return action('buy',{slot:target.slot,personal:target.personal});
  if(target&&!target.personal&&t.bank[5]&&h.reserved.length<3&&target.missing===1)return action('reserve',{slot:target.slot});
  const available=colors.filter(c=>t.bank[c]).sort((a,b)=>(target?.need[b]??0)-(target?.need[a]??0)||h.tokens[a]-h.tokens[b]);
  const first=available[0];
  if(first!==undefined&&t.bank[first]>=4&&target?.need[first]>=2)return action('take',{colors:[first,first]});
  return available.length?action('take',{colors:available.slice(0,3)}):action('pass');
}
function werewolf(room){
  const t=room.table;
  if(t.submitted)return null;
  const others=room.players.map((_,i)=>i).filter(i=>i!==room.me);
  const target=pick(others);
  if(t.stage==='day')return action('vote',{target,match:t.match});
  let targets=[];
  if(t.role==='예언자'||t.role==='강도')targets=[target];
  if(t.role==='말썽쟁이')targets=[target,pick(others.filter(i=>i!==target))];
  return action('night',{targets,match:t.match});
}
// Each player chooses from the same private view that a human in that seat receives.
export function automaticMove(room){
  if(room.phase!=='play')return null;
  if(room.classic)return classic(room);
  if(room.game==='werewolf')return werewolf(room);
  if(room.turn!==room.me)return null;
  return room.game==='dalmuti'?dalmuti(room.table):splendor(room.table,room.me);
}

