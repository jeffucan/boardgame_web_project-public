import {seats,shuffle,first,option,panel,finish,name,result,announce} from './table-utils.js';
const sizes={5:[2,3,2,3,3],6:[2,3,4,3,4],7:[2,3,3,4,4],8:[3,4,4,5,5],9:[3,4,4,5,5],10:[3,4,4,5,5]};
const evil=r=>['암살자','모르가나','모드레드의 하수인'].includes(r);
export function startAvalon(s){
  const n=s.players.length,bad=n<7?2:n<10?3:4;
  const roles=shuffle(['멀린','퍼시벌','모르가나','암살자',...Array(bad-2).fill('모드레드의 하수인'),...Array(n-bad-2).fill('아서 왕의 충성스러운 신하')]);
  s.turn=s.practice?0:first(n);s.phase='play';s.round=1;
  s.table={roles,leader:s.turn,rejects:0,stage:'원정대 구성',team:[],outcomes:[],votes:{},history:[],ballot:0};
}
function resolve(s,side){
  const t=s.table;t.victor=side;
  finish(s,seats(t.roles.length).filter(i=>evil(t.roles[i])===(side==='악')));
}
function nextLeader(s){
  const t=s.table;t.leader=(t.leader+1)%s.players.length;s.turn=t.leader;t.stage='원정대 구성';t.team=[];t.votes={};
}
export function avalonPanel(s,i){
  const t=s.table,r=t.roles[i],n=s.players.length,count=sizes[n][s.round-1];
  const p=panel(s.round+'차 원정 · '+t.stage,['내 역할 · '+r+' ('+(evil(r)?'악':'선')+')','원정대장 · '+name(s,t.leader)+' / 원정대원 '+count+'명','연속 부결 '+t.rejects+' / 5회']);
  if(evil(r)||r==='멀린')p.notes.push('악의 세력 · '+seats(n).filter(j=>evil(t.roles[j])).map(j=>name(s,j)).join(', '));
  if(r==='퍼시벌')p.notes.push('멀린 또는 모르가나 · '+seats(n).filter(j=>['멀린','모르가나'].includes(t.roles[j])).map(j=>name(s,j)).join(', '));
  if(t.team.length)p.notes.push('원정대 · '+t.team.map(j=>name(s,j)).join(', '));
  if(n>=7&&s.round===4)p.notes.push('이번 원정은 실패 카드가 2장 이상이어야 실패합니다.');
  if(t.stage==='원정대 구성'&&i===t.leader)p.pick={count,players:seats(n)};
  if(t.stage==='원정대 투표'&&t.votes[i]===undefined)p.options=[option('yes','찬성'),option('no','반대')];
  if(t.stage==='원정 수행'&&t.team.includes(i)&&t.votes[i]===undefined){
    p.options=[option('success','원정 성공')];if(evil(r))p.options.push(option('fail','원정 실패'));
  }
  if(t.stage==='암살'&&r==='암살자')p.options=seats(n).filter(j=>!evil(t.roles[j])).map(j=>option(j,name(s,j)+' 지목'));
  if(t.stage==='원정대 투표'||t.stage==='원정 수행')p.notes.push('제출 '+Object.keys(t.votes).length+' / '+(t.stage==='원정대 투표'?n:t.team.length)+'명');
  p.quest={sizes:sizes[n],outcomes:t.outcomes,role:r,side:evil(r)?'악':'선',leader:t.leader,team:t.team};
  p.journal=t.history;
  if(s.phase==='end'){p.notes.push(t.victor+' 진영 승리');t.roles.forEach((role,j)=>p.zones.push([name(s,j),role]));}
  return result(s,p);
}
export function avalonMove(s,i,key,team){
  const t=s.table,n=s.players.length;
  if(t.stage==='원정대 구성'){
    t.team=[...team].sort((a,b)=>a-b);t.stage='원정대 투표';s.turn=null;t.ballot++;
    announce(t,s.round+'차 원정대 제안',name(s,i)+' 대장이 원정대원을 골랐어요.',[t.team.map(j=>name(s,j)).join(' · ')]);return;
  }
  if(t.stage==='암살'){t.history.push('암살자가 '+name(s,Number(key))+' 지목');return resolve(s,t.roles[Number(key)]==='멀린'?'악':'선');}
  t.votes[i]=key;
  if(t.stage==='원정대 투표'){
    if(Object.keys(t.votes).length<n)return;
    const passed=Object.values(t.votes).filter(v=>v==='yes').length>n/2;
    const ballots=['yes','no'].map((vote,k)=>{
      const voters=seats(n).filter(j=>t.votes[j]===vote);
      return (k?'반대 ':'찬성 ')+voters.length+'명 · '+(voters.map(j=>name(s,j)).join(', ')||'없음');
    });
    announce(t,s.round+'차 원정대 '+(passed?'가결':'부결'),passed?'제안된 원정대가 출발합니다.':'원정대 구성이 부결됐습니다.',ballots);
    t.history.push(s.round+'차 원정대 '+(passed?'가결':'부결')+' · '+seats(n).map(j=>name(s,j)+(t.votes[j]==='yes'?' 찬성':' 반대')).join(', '));
    if(!passed){if(++t.rejects===5)return resolve(s,'악');nextLeader(s);return;}
    t.stage='원정 수행';t.votes={};t.rejects=0;t.ballot++;return;
  }
  if(Object.keys(t.votes).length<t.team.length)return;
  const fails=Object.values(t.votes).filter(v=>v==='fail').length;
  const ok=fails<(n>=7&&s.round===4?2:1);
  t.outcomes.push(ok);t.history.push(s.round+'차 원정 '+(ok?'성공':'실패')+' · 실패 카드 '+fails+'장');
  const successes=t.outcomes.filter(Boolean).length,losses=t.outcomes.length-successes;
  const after=losses===3?'악의 진영 승리':successes===3?'암살자가 멀린을 지목합니다.':(s.round+1)+'차 원정대장 · '+name(s,(t.leader+1)%n);
  announce(t,s.round+'차 원정 '+(ok?'성공':'실패'),'성공 카드 '+(t.team.length-fails)+'장 · 실패 카드 '+fails+'장',[after]);
  if(t.outcomes.filter(x=>!x).length===3)return resolve(s,'악');
  if(t.outcomes.filter(Boolean).length===3){t.stage='암살';s.turn=t.roles.indexOf('암살자');return;}
  s.round++;nextLeader(s);
}
