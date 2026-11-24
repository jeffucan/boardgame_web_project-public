import {finish,option,panel} from './table-utils.js';

const directions=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const coord=k=>'ABCDEFGH'[k%8]+(Math.floor(k/8)+1);
function captures(board,k,stone){
  if(board[k])return [];
  const flips=[];
  for(const [dx,dy] of directions){
    const line=[];
    let x=k%8+dx,y=Math.floor(k/8)+dy;
    while(x>=0&&x<8&&y>=0&&y<8){
      const at=y*8+x;
      if(board[at]!==3-stone){
        if(board[at]===stone)flips.push(...line);
        break;
      }
      line.push(at);x+=dx;y+=dy;
    }
  }
  return flips;
}
export function startOthello(s){
  const board=Array(64).fill(0);
  board[27]=board[36]=2;board[28]=board[35]=1;
  s.phase='play';s.turn=0;s.table={board,last:null,flipped:[],skipped:null};
}
export function othelloPanel(s,i){
  const t=s.table,counts=[1,2].map(stone=>t.board.filter(v=>v===stone).length);
  const p=panel(s.phase==='end'?(counts[0]===counts[1]?'무승부':s.players[s.winners[0]].name+' 승리'):'돌 놓기');
  p.discs={...t,counts};
  if(s.phase==='play'&&s.turn===i)t.board.forEach((_,k)=>{
    if(captures(t.board,k,i+1).length)p.options.push(option(k,coord(k)+'에 놓기'));
  });
  return p;
}
export function othelloMove(s,i,key){
  const t=s.table,k=Number(key),stone=i+1;
  t.flipped=captures(t.board,k,stone);t.last=k;t.skipped=null;
  for(const at of [k,...t.flipped])t.board[at]=stone;
  const canMove=seat=>t.board.some((v,j)=>!v&&captures(t.board,j,seat+1).length);
  if(canMove(1-i)){s.turn=1-i;return;}
  if(canMove(i)){t.skipped=1-i;return;}
  const margin=t.board.reduce((d,v)=>d+(v===1?1:v===2?-1:0),0);
  finish(s,margin===0?[0,1]:[margin>0?0:1]);
}
