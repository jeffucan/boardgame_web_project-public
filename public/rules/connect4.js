import {panel,option,finish} from './table-utils.js';
export function startConnect(s){s.phase='play';s.turn=0;s.table={cells:Array(42).fill(0),last:null,line:[]};}
export function dropAt(cells,c){for(let k=c+35;k>=0;k-=7)if(!cells[k])return k;return -1;}
export function lineAt(cells,k,stone){
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const line=[k];
    for(const sign of [-1,1]){
      let x=k%7,y=Math.floor(k/7);
      while(true){x+=sign*dx;y+=sign*dy;if(x<0||x>=7||y<0||y>=6||cells[y*7+x]!==stone)break;line.push(y*7+x);}
    }
    if(line.length>=4)return line;
  }
  return [];
}
export function connectPanel(s,i){
  const p=panel(s.phase==='end'?(s.table.line.length?s.players[s.winners[0]].name+' 승리':'무승부'):'말 떨어뜨리기');p.four=s.table;
  if(s.phase==='play'&&s.turn===i)for(let c=0;c<7;c++)if(!s.table.cells[c])p.options.push(option(c,(c+1)+'열에 놓기'));
  return p;
}
export function connectMove(s,i,choice){
  const t=s.table,k=dropAt(t.cells,Number(choice));t.cells[k]=i+1;t.last=k;t.line=lineAt(t.cells,k,i+1);
  if(t.line.length)return finish(s,[i]);if(!t.cells.includes(0))return finish(s,[0,1]);s.turn=1-i;
}
