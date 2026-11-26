import {seats,panel,option,finish,result} from './table-utils.js';

function stonesStart(s){
  s.phase='play';s.turn=0;s.table={piles:[5,7,9]};
}
function stonesView(s,i){
  const p=panel('마지막 돌을 가져가세요',['한 더미에서 한 번에 1~3개']);
  p.stones=s.table.piles;
  if(s.phase==='play'&&s.turn===i)p.stones.forEach((count,j)=>{
    for(let n=1;n<=Math.min(count,3);n++)p.options.push(option(j+':'+n,(j+1)+'번 더미에서 '+n+'개'));
  });
  return result(s,p);
}
function stonesMove(s,i,k){
  const [pile,n]=k.split(':').map(Number);
  s.table.piles[pile]-=n;
  if(s.table.piles.every(n=>n===0))return finish(s,[i]);
  s.turn=1-i;
}
export const stones=[stonesStart,stonesView,stonesMove];

export function hasFifteen(numbers){
  return numbers.some((a,i)=>numbers.some((b,j)=>j>i&&numbers.some((c,k)=>k>j&&a+b+c===15)));
}
function fifteenStart(s){
  s.phase='play';s.turn=0;s.table={taken:[[],[]],last:null};
}
function fifteenView(s,i){
  const p=panel('내 숫자 세 개로 합 15 만들기',['1부터 9까지 각 숫자는 한 번만 가져갈 수 있어요.']);
  p.fifteen=s.table.taken;p.lastNumber=s.table.last;
  if(s.phase==='play'&&s.turn===i){
    p.options=seats(9).map(n=>n+1).filter(n=>!p.fifteen.some(row=>row.includes(n))).map(n=>option(n,n+' 가져가기'));
  }
  if(s.phase==='end'&&s.winners.length===2){p.title='무승부';return p;}
  return result(s,p);
}
function fifteenMove(s,i,k){
  const n=Number(k),t=s.table;
  t.taken[i].push(n);t.last=n;
  if(hasFifteen(t.taken[i]))return finish(s,[i]);
  if(t.taken[0].length+t.taken[1].length===9)return finish(s,[0,1]);
  s.turn=1-i;
}
export const fifteen=[fifteenStart,fifteenView,fifteenMove];
