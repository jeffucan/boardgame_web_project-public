export const additions={
  stones:{name:'마지막 조약돌',mark:'● ● ●',min:2,max:2,practice:2,difficulty:'쉬움',minutes:5,genre:'수 읽기',intro:'한 더미에서 돌을 1~3개씩 가져가요. 마지막 돌을 챙기면 승리합니다.',rules:'세 더미에서 시작해요. 차례마다 원하는 한 더미에서 돌을 1~3개 가져가세요. 테이블의 마지막 돌을 가져간 사람이 이겨요.'},
  fifteen:{name:'딱 열다섯',mark:'4 · 9 · 2',min:2,max:2,practice:2,difficulty:'쉬움',minutes:5,genre:'수 읽기',intro:'숫자 타일을 골라 내 타일 세 개의 합을 먼저 15로 만드세요.',rules:'1부터 9까지 각 숫자 타일은 하나뿐이에요. 차례마다 하나를 가져가고 내 타일 중 서로 다른 세 개의 합이 15가 되면 이겨요. 모두 가져갔는데도 승자가 없으면 무승부예요.'},
  halli:{name:'할리갈리',min:2,max:6,practice:3,difficulty:'쉬움',minutes:15,genre:'순발력',intro:'모두의 맨 위 카드에서 같은 과일이 정확히 다섯 개인 순간 종을 치세요.',rules:'차례대로 한 장씩 뒤집고 누구나 종을 칠 수 있어요. 맞으면 펼쳐진 카드를 모두 받고, 틀리면 다른 사람에게 한 장씩 줍니다. 이 개발판은 뽑을 카드가 남은 사람이 한 명이 되면 끝나요. 온라인에서는 서버가 먼저 접수한 종을 판정합니다.'},
  bang:{name:'뱅',min:4,max:7,practice:4,difficulty:'보통',minutes:30,genre:'정체 추리',intro:'보안관과 무법자의 결투. 거리를 재고 뱅!을 낼 상대를 고르세요.',rules:'보안관과 부관은 무법자와 배신자를 모두 제거하고, 무법자는 보안관을 쓰러뜨리세요. 배신자는 혼자 살아남아야 합니다. 보통 매 차례 두 장을 뽑고 뱅!은 한 번 사용해요. 볼캐닉은 사거리 1이며 여러 번 공격할 수 있어요. 빗나감!으로 피하거나 맥주로 회복하세요. 차례를 마치려면 생명 수 이하로 손패를 줄여야 해요. 개발판은 연사 권총과 거리 장비를 장착할 수 있어요. 결투에선 번갈아 뱅!으로 응수하고, 개틀링과 인디언!에는 다른 참가자가 순서대로 응답해요. 잡화점에선 차례대로 공개 카드 한 장을 가져가요. 이 개발판에서 감옥은 다음 차례를 절반 확률로 건너뛰게 하고, 다이너마이트는 상대 앞에 두면 상대의 다음 차례에 생명 1~2를 깎아요. 폭발로 생명이 1 미만으로 내려가지는 않아요. 직업과 능력은 공개이며, 보안관을 제외한 진영은 비밀입니다. 상인은 손패를 한 장 더 남길 수 있어요.'},
  yacht:{name:'요트 다이스',min:1,max:4,practice:2,difficulty:'쉬움',minutes:20,genre:'주사위',intro:'주사위 다섯 개 중 남길 눈을 골라 열두 칸의 점수표를 채워요.',rules:'첫 굴림은 자동이에요. 남길 주사위를 눌러 고정하고 최대 두 번 더 굴리세요. 원하는 항목에 한 번씩 점수를 기록합니다. 숫자 여섯 칸의 합이 63점 이상이면 35점 보너스, 같은 눈 다섯 개는 50점이에요. 12차례 뒤 총점이 높은 사람이 이깁니다.'},
  hanoi:{retired:true,name:'하노이의 탑',min:1,max:1,practice:1,difficulty:'쉬움',minutes:5,genre:'1인 퍼즐',intro:'원반 세 개를 마지막 기둥으로 옮겨 보세요. 일곱 번이면 충분해요.',rules:'한 번에 맨 위 원반 한 개를 옮길 수 있어요. 작은 원반 위에는 큰 원반을 놓을 수 없어요. 세 원반이 모두 세 번째 기둥에 모이면 성공입니다.'},
  lights:{name:'라이트 아웃',min:1,max:1,practice:1,difficulty:'보통',minutes:5,genre:'1인 퍼즐',intro:'전등 하나를 누르면 옆 전등도 바뀌어요. 열여섯 칸의 불을 모두 꺼 보세요.',rules:'누른 칸과 바로 위·아래·왼쪽·오른쪽 칸이 함께 켜지거나 꺼져요. 네 줄의 전등을 모두 끄면 성공입니다. 새 판은 항상 풀 수 있는 배치로 시작해요.'},
  nothanks:{name:'노땡스',min:3,max:7,practice:3,difficulty:'쉬움',minutes:15,genre:'베팅',intro:'칩 하나로 카드를 넘길까요, 쌓인 칩과 함께 받을까요?',rules:'3~35 카드 중 9장을 빼고 시작해요. 내 차례에 칩 하나를 내고 다음 사람에게 넘기거나 카드와 쌓인 칩을 모두 가져가세요. 받으면 다음 카드도 먼저 결정해요. 연속된 숫자는 가장 작은 수만 벌점으로 더하고 남은 칩은 한 개당 1점을 빼요. 가장 낮은 점수가 이겨요.'},
  code777:{name:'코드 777',min:2,max:5,practice:3,difficulty:'어려움',minutes:20,genre:'숫자 추리',intro:'친구들만 볼 수 있는 내 숫자 세 개. 질문의 답을 모아 선언하세요.',rules:'1은 한 개, 2는 두 개, 같은 방식으로 7은 일곱 개예요. 상대의 숫자와 공개 단서를 비교해 내 숫자 세 개를 작은 순서로 선언하세요. 이 개발판은 색상 질문을 생략하고, 어느 숫자가 몇 개 보이는지 자동으로 답합니다. 내 차례에 질문하거나 선언하고, 처음 맞힌 사람이 이겨요. 틀리면 내 받침대를 교체하고 단서를 새로 모읍니다.'},
  davinci:{name:'다빈치 코드',min:2,max:4,practice:3,difficulty:'보통',minutes:15,genre:'숫자 추리',intro:'흑백 타일의 순서를 단서로 상대가 숨긴 숫자를 맞히세요.',rules:'0~11의 흑백 타일을 작은 수부터 놓고 같은 수는 흑이 앞서요. 타일을 뽑아 상대 타일 하나를 지목하세요. 맞히면 계속 도전하거나 멈출 수 있어요. 틀리면 방금 뽑은 타일을 공개해요. 더 뽑을 타일이 없으면 오답 시 내 첫 비공개 타일을 엽니다. 끝까지 자기 숫자를 숨긴 사람이 이겨요. 조커를 제외한 기본판입니다.'}
};
for(const game of Object.values(additions))game.name+=' (개발중)';

export function addLibraryCards(el){
  const library=document.querySelector('.game-options'),rules=document.getElementById('rules');
  for(const [id,g] of Object.entries(additions)){
    if(g.retired)continue;
    const card=el('label',undefined,'game-option '+id),input=el('input');
    Object.assign(input,{type:'radio',name:'game',value:id});
    const cover=g.mark?el('span',g.mark,'cover duel-cover '+id):el('img',undefined,'cover');
    if(g.mark)cover.setAttribute('aria-hidden','true');
    else Object.assign(cover,{src:'/'+id+'.webp',alt:'',width:400,height:400,loading:'lazy'});
    const info=el('span',undefined,'game-copy'),people=g.min===g.max?g.min:g.min+'–'+g.max;
    info.append(el('span',people+'인 · '+g.genre,'game-meta'),el('strong',g.name),el('span',g.intro,'tile-desc'));
    const check=el('span',undefined,'game-check');check.setAttribute('aria-hidden','true');card.append(input,cover,check,info);library.append(card);
    const sheet=el('section',undefined,'rule-sheet');sheet.dataset.rules=id;sheet.hidden=true;
    sheet.append(el('h2',g.name),el('p',g.rules));rules.append(sheet);
  }
}

