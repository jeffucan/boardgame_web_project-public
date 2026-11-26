import {seats,shuffle,panel,option,finish,result,die} from './table-utils.js';

function lights(board,i){
  for(const j of seats(16)){
    if(Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))<=1)board[j]=!board[j];
  }
}
function startPuzzle(s){
  s.phase='play';s.turn=0;s.table={steps:0,pegs:[[3,2,1],[],[]],board:Array(16).fill(false)};
  if(s.game==='lights'){
    for(const i of shuffle(seats(16)).slice(0,6))lights(s.table.board,i);
    if(!s.table.board.some(Boolean))lights(s.table.board,0);
  }
}
function puzzleView(s,i){
  const t=s.table,hanoi=s.game==='hanoi',p=panel(hanoi?'원반 세 개를 오른쪽 기둥으로':'불을 모두 끄세요',[t.steps+'회 이동']);
  if(hanoi){
    p.pegs=t.pegs;
    if(i===0)for(const a of seats(3))for(const b of seats(3)){
      const top=t.pegs[a].at(-1);
      if(top&&(t.pegs[b].at(-1)??Infinity)>top)p.options.push(option(a+':'+b,(a+1)+'번 → '+(b+1)+'번'));
    }
  }else{
    p.lights=t.board;
    if(i===0)p.options=seats(16).map(j=>option(j,(j+1)+'번 전등'));
  }
  return result(s,p);
}
function puzzleMove(s,i,k){
  const t=s.table;t.steps++;
  if(s.game==='hanoi'){
    const [a,b]=k.split(':');t.pegs[b].push(t.pegs[a].pop());
    if(t.pegs[2].length===3)finish(s,[0]);
  }else{lights(t.board,Number(k));if(!t.board.some(Boolean))finish(s,[0]);}
}
export const puzzle=[startPuzzle,puzzleView,puzzleMove];

const labels=['에이스','듀얼','트리플','쿼드','펜타','헥사','초이스','포 다이스','풀 하우스','스몰 스트레이트','라지 스트레이트','요트'];
export function yachtScores(dice){
  const counts=seats(6).map(i=>dice.filter(d=>d===i+1).length);
  const total=dice.reduce((a,b)=>a+b,0),run=counts.map(n=>n?'1':'0').join('');
  return [...counts.map((n,i)=>n*(i+1)),total,Math.max(...counts)>=4?total:0,counts.includes(3)&&counts.includes(2)?total:0,run.includes('1111')?15:0,run.includes('11111')?30:0,counts.includes(5)?50:0];
}
const totalScore=sheet=>sheet.reduce((a,v)=>a+(v??0),0)+(sheet.slice(0,6).reduce((a,v)=>a+(v??0),0)>=63?35:0);
function yachtTurn(t){t.rolls=1;t.held=0;t.dice=seats(5).map(die);}
function yachtStart(s){
  s.turn=0;s.round=1;s.phase='play';s.table={sheets:s.players.map(()=>Array(12).fill(null))};yachtTurn(s.table);
}
function yachtView(s,i){
  const t=s.table,values=yachtScores(t.dice),p=panel('요트 점수판',['굴림 '+t.rolls+' / 3 · 남길 주사위를 누른 뒤 다시 굴리세요.']);
  p.diceGame={values:t.dice,held:t.held,rolls:t.rolls};p.sheets=t.sheets;p.labels=labels;
  if(s.turn===i){
    if(t.rolls<3){
      seats(5).forEach(j=>p.options.push(option('hold:'+j,(j+1)+'번 주사위 고정')));
      if(t.held!==31)p.options.push(option('roll','다시 굴리기'));
    }
    t.sheets[i].forEach((v,j)=>{if(v===null)p.options.push(option('score:'+j,labels[j]+' · '+values[j]+'점'));});
  }
  s.players.forEach((pl,j)=>p.zones.push([pl.name,totalScore(t.sheets[j])+'점']));
  return result(s,p);
}
function yachtMove(s,i,k){
  const t=s.table,[action,n]=k.split(':');
  if(action==='hold'){t.held^=1<<Number(n);return;}
  if(action==='roll'){t.rolls++;t.dice=t.dice.map((v,j)=>t.held&(1<<j)?v:die());return;}
  t.sheets[i][n]=yachtScores(t.dice)[n];
  s.turn=(i+1)%s.players.length;
  if(s.turn===0)s.round++;
  if(s.round===13){const sums=t.sheets.map(totalScore);return finish(s,seats(sums.length).filter(j=>sums[j]===Math.max(...sums)));}
  yachtTurn(t);
}
export const yacht=[yachtStart,yachtView,yachtMove];

