import {panel,option,finish,result} from './table-utils.js';
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const coord=k=>'ABCDEFGHI'[k%9]+(1+Math.floor(k/9));
function graph(walls){
  const grid=Array.from({length:81},(_,k)=>dirs.map(([dx,dy])=>{
    const x=k%9+dx,y=Math.floor(k/9)+dy;return x<0||x>8||y<0||y>8?-1:x+9*y;
  }));
  for(const [v,x,y] of walls){
    const cell=x+9*y;
    for(const k of [cell,cell+(v==='h'?1:9)]){
      const d=v==='h'?2:1,j=grid[k][d];grid[k][d]=-1;grid[j][(d+2)%4]=-1;
    }
  }
  return grid;
}
function goal(k,edge){return [k<9,k%9===8,k>=72,k%9===0][edge];}
function distances(grid,edge){
  const dist=Array(81).fill(99),queue=[];
  for(let k=0;k<81;k++)if(goal(k,edge)){dist[k]=0;queue.push(k);}
  for(let i=0;i<queue.length;i++)for(const j of grid[queue[i]])if(j>=0&&dist[j]===99){dist[j]=1+dist[queue[i]];queue.push(j);}
  return dist;
}
function clashes([o,x,y],[v,a,b]){
  if(o!==v)return x===a&&y===b;
  return o==='h'?y===b&&Math.abs(x-a)<2:x===a&&Math.abs(y-b)<2;
}
export function startQuoridor(s){
  const four=s.players.length===4;
  s.table={pawns:four?[76,36,4,44]:[76,4],edges:four?[0,1,2,3]:[0,2],stock:Array(s.players.length).fill(four?5:10),walls:[]};
  s.phase='play';s.turn=0;
}
export function quoridorPanel(s,i){
  const t=s.table,p=panel('말 이동 또는 울타리 놓기');
  p.race=t;
  if(s.phase!=='play'||s.turn!==i)return result(s,p);
  const grid=graph(t.walls),from=t.pawns[i],targets=new Set(),dist=distances(grid,t.edges[i]);
  grid[from].forEach((j,d)=>{
    if(j<0)return;
    if(!t.pawns.includes(j)){targets.add(j);return;}
    const beyond=grid[j][d];
    if(beyond>=0&&!t.pawns.includes(beyond)){targets.add(beyond);return;}
    for(const side of [(d+1)%4,(d+3)%4]){
      const k=grid[j][side];if(k>=0&&!t.pawns.includes(k))targets.add(k);
    }
  });
  for(const k of targets)p.options.push({...option('m:'+k,coord(k)+' 이동'),distance:dist[k]});
  if(t.stock[i])for(const v of ['h','v'])for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const wall=[v,x,y];if(t.walls.some(w=>clashes(w,wall)))continue;
    const next=graph([...t.walls,wall]);
    if(t.pawns.every((pos,j)=>distances(next,t.edges[j])[pos]<99))p.options.push(option([v,x,y].join(':'),coord(x+9*y)+' '+(v==='h'?'가로':'세로')+' 울타리'));
  }
  return p;
}
export function quoridorMove(s,i,key){
  const [type,a,b]=key.split(':'),t=s.table;
  if(type==='m'){t.pawns[i]=Number(a);if(goal(Number(a),t.edges[i]))return finish(s,[i]);}
  else{t.walls.push([type,Number(a),Number(b)]);t.stock[i]--;}
  s.turn=(i+1)%t.pawns.length;
}
