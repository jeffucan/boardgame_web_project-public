import {classicGame,classicStart,classicView,classicMove} from './rules/classic.js';
import {startStrategy,strategyView,strategyMove} from './rules/strategy.js';
import {automaticMove} from './practice-bots.js';
import {additions} from './developing.js';
const setup={...Object.fromEntries(Object.entries(additions).map(([id,g])=>[id,[g.practice,g.intro]])),
  quoridor:[2,'밝은 칸을 눌러 말을 옮기거나 울타리 방향을 골라 길목을 막으세요.'],
  saboteur:[4,'내 역할을 확인하고 손패를 고르세요. 통로는 회전해서 놓을 수 있고, 카드를 버리는 것도 한 차례입니다.'],
  connect4:[2,'원하는 열을 눌러 말을 떨어뜨리세요. 가로·세로·대각선으로 네 개를 이으면 이겨요.'],
  othello:[2,'검은 돌로 먼저 시작해요. 작은 점이 있는 칸을 눌러 상대 돌을 뒤집어 보세요.'],
  dice:[3,'개인 주사위와 중립 주사위를 함께 굴려 보세요. 눈을 고르면 같은 눈이 모두 해당 카지노에 놓여요.'],
  auction:[3,'먼저 테이블을 골라 칩을 놓아 보세요. 네 번째 칩까지 놓으면 레이즈·덫·속임수를 숨길 차례예요.'],
  splendor:[3,'보석 가져오기에서 조합을 고르고 확정을 누르세요. 비용이 모인 개발 카드는 시장에서 구매할 수 있어요.'],
  dalmuti:[4,'손패를 살펴보고 낼 카드와 장수를 정하세요. 다음 사람은 같은 장수로 더 낮은 숫자를 내거나 패스해요.'],
  werewolf:[5,'처음 받은 역할을 확인하고 밤 행동을 정하세요. 아침에는 나만의 밤 기록을 보고 투표해요.'],
  avalon:[5,'첫 원정대장은 나예요. 원정대원 두 명을 고르고 제안하면 찬반 투표가 시작돼요.'],
  coup:[3,'소득으로 코인을 받거나 역할을 주장해 보세요. 자동 플레이어도 도전하거나 저지할 수 있어요.'],
};
const botNames=['소라','나루','해솔','파도'];
export function practiceSession(game){
  const [count,hint]=setup[game];
  const key='club-practice-v1:'+game;
  const classic=classicGame(game);
  const start=classic?classicStart:startStrategy;
  const view=classic?classicView:strategyView;
  const move=classic?classicMove:strategyMove;
  function fresh(){
    const players=['나',...botNames.slice(0,count-1)].map(name=>({name,ready:true}));
    const s={game,practice:true,players,matchId:crypto.randomUUID(),revision:0,gameVersion:0,
      chat:[{id:crypto.randomUUID(),name:'연습 안내',text:hint}]};
    start(s);return s;
  }
  let s;
  try{s=JSON.parse(sessionStorage.getItem(key));}catch{}
  if(!s?.practice||s.game!==game||s.players?.length!==count||!s.table)s=fresh();
  let nextBot=0;
  const save=()=>sessionStorage.setItem(key,JSON.stringify(s));
  const project=i=>view(s,i,'연습방',s.revision);
  function snapshot(){return {room:project(0)};}
  function update(gameChanged=true){
    s.revision++;if(gameChanged){s.gameVersion++;nextBot=Date.now()+510;}
    save();return snapshot();
  }
  function playSeat(seat,action,fields){
    const before=s.table.stage;
    const issue=move(s,seat,action,fields);
    if(issue)throw Error(issue);
    if(game==='werewolf'&&before==='night'&&s.table.stage==='day'){
      for(let i=1;i<s.players.length;i++){
        const mine=project(i).table;
        const text=mine.role==='늑대인간'||mine.role==='마을주민'
          ?'나는 마을주민이야. 밤에 본 단서가 있으면 말해 줘.'
          :'처음 받은 역할은 '+mine.role+'였어. '+(mine.note||'밤에는 가만히 있었어.');
        s.chat.push({id:crypto.randomUUID(),name:s.players[i].name,text});
      }
      s.chat=s.chat.slice(-60);
    }
  }
  function stepBot(){
    if(s.phase!=='play'||Date.now()<nextBot)return false;
    if(game==='halli'){
      for(let seat=1;seat<s.players.length;seat++){const a=automaticMove(project(seat));
        if(a?.fields.choice==='bell'){playSeat(seat,a.name,a.fields);return true;}}
    }
    if(s.turn===0)return false;
    const human=project(0);
    if(s.turn==null&&(classic?(human.panel.pick||human.panel.options.length):!human.table.submitted))return false;
    const seats=s.turn==null?s.players.map((_,i)=>i).slice(1):[s.turn];
    for(const seat of seats){
      const play=automaticMove(project(seat));if(!play)continue;
      playSeat(seat,play.name,play.fields);
      return true;
    }
    return false;
  }
  save();
  return {request(action,b={},revision){
    if(action==='state'){
      if(stepBot())return update();
      return revision===s.revision?undefined:snapshot();
    }
    if(action==='leave'){sessionStorage.removeItem(key);return {left:true};}
    if(action==='reset'&&s.phase==='end'){s=fresh();return update();}
    if(action==='chat'){
      if(!s.chat.some(m=>m.id===b.id))s.chat.push({id:b.id,name:s.players[0].name,text:b.text});
      s.chat=s.chat.slice(-60);return update(false);
    }
    playSeat(0,action,b);
    return update();
  }};
}

