import { BRANCHES, BRANCHES_HANJA, ILJU_SLUGS, STEMS, STEMS_HANJA } from './saju';

interface StemProfile {
  image: string;
  personality: string;
  love: string;
  signal: string;
  contact: string;
  strength: string;
  caution: string;
}

const STEM_PROFILES: Record<string, StemProfile> = {
  갑: {
    image: '큰 나무',
    personality:
      '곧게 자란 큰 나무처럼 방향이 분명하고 앞으로 나아가는 힘이 있어요. 자기 기준이 뚜렷하고, 한번 세운 목표는 쉽게 꺾지 않습니다.',
    love:
      '좋아하는 사람에게는 리드하려는 마음이 먼저 생겨요. 상대를 자기 계획 안에 넣고, 앞으로의 방향을 함께 그리고 싶어 합니다.',
    signal:
      '"이번 주말에 시간 돼?"처럼 구체적으로 제안하고, 상대가 어려운 일이 있으면 해결 방법을 찾아 옵니다.',
    contact: '연락은 결론부터. 길게 떠보기보다 용건을 분명히 말하고 답을 기다리는 편이에요.',
    strength: '추진력과 책임감. 관계를 실제 행동으로 앞으로 밀고 나갑니다.',
    caution: '내 방식이 옳다는 확신이 강해 상대의 속도를 놓칠 수 있어요.',
  },
  을: {
    image: '풀과 꽃',
    personality:
      '부드럽게 휘어지면서도 끝까지 살아남는 풀처럼 유연하고 섬세해요. 분위기를 잘 읽고 사람 사이를 자연스럽게 잇습니다.',
    love:
      '좋아하는 마음을 바로 말하기보다 상대에게 맞춰 가며 천천히 깊어지는 쪽이에요. 대신 마음이 커질수록 표현이 조심스러워집니다.',
    signal:
      '상대의 취향을 기억해 메뉴·장소·선물에 반영하고, 대화에서 상대가 편안한지 계속 살핍니다.',
    contact: '답장을 오래 고민하고 정중하게 씁니다. 먼저 연락하기보다 답장을 붙잡고 있는 시간이 길어요.',
    strength: '배려와 적응력. 상대가 편안함을 느끼게 만드는 힘이 있습니다.',
    caution: '눈치를 보다가 결정을 미루면 상대가 신호를 놓칠 수 있어요.',
  },
  병: {
    image: '태양',
    personality:
      '태양처럼 밝고 존재감이 큰 유형이에요. 감정이 얼굴에 그대로 드러나고, 사람들 앞에서 에너지를 발산합니다.',
    love:
      '좋아하면 숨기지 못해요. 표현이 크고 상대를 자랑하고 싶어 하며, 관계가 눈에 띄는 것을 두려워하지 않습니다.',
    signal:
      '칭찬이 크고 리액션이 확실해요. 단체 자리에서 상대를 자연스럽게 자기 옆으로 부릅니다.',
    contact: '연락이 빠르고 이모티콘·사진이 많아요. 답이 없으면 한 번 더 밀어붙입니다.',
    strength: '분위기를 밝히는 힘. 상대를 특별하게 느끼게 만듭니다.',
    caution: '기분 기복이 표현에 그대로 묻어나 상대가 혼란스러울 수 있어요.',
  },
  정: {
    image: '촛불',
    personality:
      '촛불처럼 한 곳을 조용히 비추는 유형이에요. 겉으로는 차분하지만 안쪽에는 뜨거운 집중이 있습니다.',
    love:
      '좋아하는 사람에게 시선이 오래 머물고, 작은 것까지 기억해요. 표현은 절제되어 있지만 마음의 밀도는 높습니다.',
    signal:
      '상대의 말을 정확히 기억해 나중에 조용히 꺼내고, 힘들어 보이면 먼저 알아챕니다.',
    contact: '연락은 짧지만 정확해요. 감정이 담긴 한 문장을 오래 준비합니다.',
    strength: '섬세한 관찰과 집중. 상대의 작은 변화를 놓치지 않습니다.',
    caution: '서운함을 쌓아 두다가 갑자기 식어 버릴 수 있어요.',
  },
  무: {
    image: '산',
    personality:
      '산처럼 쉽게 흔들리지 않는 안정감이 있어요. 말수는 적지만 한번 맡은 일은 끝까지 책임집니다.',
    love:
      '좋아하는 마음을 말로 잘 하지 않지만, 상대의 생활에 필요한 것을 조용히 챙기는 방식으로 표현해요.',
    signal: '약속을 지키고, 필요한 것을 미리 준비해 두고, 상대의 일정을 기억합니다.',
    contact: '연락은 규칙적이고 짧아요. 답장이 늦어도 내용은 성실합니다.',
    strength: '신뢰와 안정. 오래 곁에 있을 수 있는 사람이라는 느낌을 줍니다.',
    caution: '표현이 적어 상대가 마음을 확신하지 못할 수 있어요.',
  },
  기: {
    image: '정원',
    personality:
      '정원을 가꾸듯 사람과 관계를 돌보는 유형이에요. 현실적이고 포용력이 있으며, 주변을 편안하게 만듭니다.',
    love:
      '좋아하는 사람에게는 챙길 것이 많아져요. 밥은 먹었는지, 어디 아픈지 계속 신경 쓰는 쪽입니다.',
    signal: '상대의 생활을 세심하게 챙기고, 좋아하는 것을 기억해 준비합니다.',
    contact: '연락은 자주는 아니지만 따뜻하고 구체적이에요.',
    strength: '포용력과 생활력. 관계의 살림을 잘 꾸립니다.',
    caution: '속마음을 감추고 챙기기만 하다 서운함이 쌓일 수 있어요.',
  },
  경: {
    image: '칼날',
    personality:
      '칼처럼 시원하고 결단이 빠른 유형이에요. 의리가 있고 직설적이며, 돌려 말하기보다 사실을 말합니다.',
    love:
      '좋아하면 직접적으로 표현하고, 상대를 지키려는 의리가 강해요. 대신 서운함도 정면으로 말합니다.',
    signal: '상대를 놀리거나 장난치면서 관심을 보이고, 어려운 일이 생기면 바로 나섭니다.',
    contact: '연락이 짧고 빠른 편이에요. 답장이 늦으면 이유를 확인합니다.',
    strength: '결단과 의리. 위기에서 믿을 수 있는 사람입니다.',
    caution: '직설적인 말이 상처가 될 수 있어요.',
  },
  신: {
    image: '보석',
    personality:
      '보석처럼 자기 기준이 또렷하고 감각이 세련된 유형이에요. 완벽을 추구하고, 좋아하고 싫어하는 것이 분명합니다.',
    love:
      '마음에 든 사람에게는 기준이 확실하게 열려요. 대신 그 기준에 들기까지 시간이 걸립니다.',
    signal: '상대의 스타일·취향을 구체적으로 칭찬하고, 자기 기준에 맞는 사람이라고 말합니다.',
    contact: '답장은 정돈되어 있고, 무성의한 답장에는 쉽게 반응하지 않아요.',
    strength: '세련된 감각과 기준. 관계의 질을 높입니다.',
    caution: '기준이 높아 상대가 긴장할 수 있어요.',
  },
  임: {
    image: '바다',
    personality:
      '바다처럼 넓고 깊은 유형이에요. 겉으로는 유연해 보이지만 속에는 자기 세계와 생각이 깊게 자리합니다.',
    love:
      '좋아하는 사람에게는 넓게 품어 주지만, 자기 속을 다 보여 주지는 않아요. 그래서 상대는 편안하면서도 궁금해집니다.',
    signal: '상대의 이야기를 깊이 들어 주고, 갑자기 밤에 진지한 이야기를 꺼냅니다.',
    contact: '연락은 자유롭고 리듬이 일정하지 않아요. 대신 대화가 시작되면 깊어집니다.',
    strength: '포용력과 지혜. 상대가 자기 이야기를 하게 만듭니다.',
    caution: '속을 모르겠다는 말을 들을 수 있어요. 한 번은 분명히 말해 주세요.',
  },
  계: {
    image: '비',
    personality:
      '비처럼 조용히 스며드는 유형이에요. 감수성이 섬세하고 직관이 빠르며, 분위기의 작은 변화를 먼저 느낍니다.',
    love:
      '좋아하는 마음을 직접 말하기 어려워하고, 상대의 반응을 오래 살펴요. 대신 한번 마음을 주면 깊이 남습니다.',
    signal: '상대의 기분을 먼저 알아채고, 말하지 않은 것까지 짚어 줍니다.',
    contact: '답장을 오래 쓰고, 감정이 실린 짧은 문장을 보냅니다.',
    strength: '섬세한 공감과 직관. 말하지 않은 마음을 읽습니다.',
    caution: '회피하다 마음을 접는 경우가 있어요. 확인 질문이 필요합니다.',
  },
};

interface BranchProfile {
  personality: string;
  love: string;
  signal: string;
  contact: string;
  caution: string;
}

const BRANCH_PROFILES: Record<string, BranchProfile> = {
  자: {
    personality: '생각이 많고 밤에 감정이 깊어지는 자리예요. 조용히 관찰하다가 마음을 정합니다.',
    love: '감정을 바로 말하지 않고 마음속에서 오래 숙성시켜요. 대신 한번 정하면 흔들림이 적습니다.',
    signal: '늦은 시간의 진지한 대화, 상대의 말을 오래 기억하는 모습으로 드러납니다.',
    contact: '연락은 밤에 길어지는 편이에요. 낮보다 밤에 진심이 나옵니다.',
    caution: '생각이 많아 확인 없이 혼자 결론을 내릴 수 있어요.',
  },
  축: {
    personality: '느리지만 진득한 자리예요. 쉽게 마음을 열지 않지만 한번 열면 오래갑니다.',
    love: '좋아하는 사람에게 시간을 오래 쓰고, 현실적인 도움으로 마음을 보여요.',
    signal: '상대를 위해 시간을 내고, 약속을 오래 유지하는 것으로 드러납니다.',
    contact: '답장이 느릴 수 있지만 내용은 성실해요.',
    caution: '표현이 느려 상대가 기다리다 지칠 수 있어요.',
  },
  인: {
    personality: '추진력이 강하고 먼저 움직이는 자리예요. 호기심이 많고 새로운 것을 좋아합니다.',
    love: '좋아하면 먼저 다가가고, 함께할 일을 계속 만듭니다.',
    signal: '갑자기 만나자고 제안하고, 상대를 자기 활동에 끌어들입니다.',
    contact: '연락이 빠르고 즉흥적이에요.',
    caution: '속도가 빨라 상대가 따라오기 어려울 수 있어요.',
  },
  묘: {
    personality: '섬세하고 감수성이 풍부한 자리예요. 분위기와 감정의 결을 잘 읽습니다.',
    love: '좋아하는 마음을 예쁘게 표현하고 싶어 하지만, 쉽게 다가가지는 못해요.',
    signal: '작은 선물, 음악, 사진처럼 감각적인 것으로 마음을 보여 줍니다.',
    contact: '답장이 정성스럽고 감정이 담겨 있어요.',
    caution: '상처를 받으면 조용히 물러나므로 확인이 필요해요.',
  },
  진: {
    personality: '변화와 호기심이 많은 자리예요. 새로운 것을 시도하고 사람을 잘 이끕니다.',
    love: '좋아하는 사람에게 재미있는 경험을 계속 제안해요.',
    signal: '같이 해 볼 것을 계획하고, 상대의 반응을 즐깁니다.',
    contact: '연락은 활발하지만 리듬이 일정하지 않아요.',
    caution: '흥미가 식으면 갑자기 시원해질 수 있어요.',
  },
  사: {
    personality: '뜨겁고 직진하는 자리예요. 감정이 분명하고 질투도 분명합니다.',
    love: '좋아하면 빠르게 표현하고, 상대를 독점하고 싶어 해요.',
    signal: '칭찬과 스킨십 시도, 다른 사람에 대한 견제로 드러납니다.',
    contact: '연락이 빠르고 감정이 그대로 묻어나요.',
    caution: '감정 기복이 커서 상대가 피로할 수 있어요.',
  },
  오: {
    personality: '화려하고 인기가 많은 자리예요. 표현이 밝고 사람을 즐겁게 합니다.',
    love: '좋아하는 사람에게 애정 표현을 아끼지 않아요.',
    signal: '리액션과 칭찬이 커지고, 함께하는 시간을 자주 만들죠.',
    contact: '연락이 잦고 이모티콘이 많아요.',
    caution: '주변 사람에게도 비슷하게 다정해 구분이 필요해요.',
  },
  미: {
    personality: '정이 많고 다정한 자리예요. 상대를 세심하게 챙기지만 집착으로 변할 수 있습니다.',
    love: '좋아하는 사람에게 깊이 몰입하고, 오래 곁에 있고 싶어 해요.',
    signal: '상대의 일상까지 세세하게 묻고 챙깁니다.',
    contact: '답장이 길고 감정이 담겨 있어요.',
    caution: '서운함을 쌓아 두면 크게 터질 수 있어요.',
  },
  신: {
    personality: '시원시원하고 논리적인 자리예요. 감정보다 상황을 정리해서 말합니다.',
    love: '좋아하는 사람에게 실질적인 도움과 조언으로 마음을 보여요.',
    signal: '상대의 문제를 해결해 주고, 자기 계획에 상대를 넣습니다.',
    contact: '연락은 짧고 정확해요.',
    caution: '분석적으로 말해 상대가 차갑게 느낄 수 있어요.',
  },
  유: {
    personality: '깔끔하고 기준이 분명한 자리예요. 자기 세계가 정돈되어 있습니다.',
    love: '마음에 드는 사람에게만 기준을 낮추고, 세련된 방식으로 다가가요.',
    signal: '상대의 스타일을 칭찬하고, 자기 취향을 공유합니다.',
    contact: '답장이 정돈되어 있고 무성의한 연락은 잘 하지 않아요.',
    caution: '도도해 보여 상대가 다가가기 어려울 수 있어요.',
  },
  술: {
    personality: '의리와 책임감이 강한 자리예요. 무뚝뚝하지만 믿을 만합니다.',
    love: '좋아하는 사람을 지키려는 마음이 강하고, 약속을 중요하게 여깁니다.',
    signal: '상대를 위해 시간을 내고, 어려울 때 가장 먼저 나섭니다.',
    contact: '연락은 짧고 실용적이에요.',
    caution: '표현이 없어 상대가 마음을 모를 수 있어요.',
  },
  해: {
    personality: '감성적이고 포용력이 큰 자리예요. 사람의 마음을 잘 읽고 품어 줍니다.',
    love: '좋아하는 사람에게 깊이 공감하고, 밀당보다 진심으로 다가가요.',
    signal: '상대의 이야기를 오래 들어 주고, 자기 약한 부분을 보여 줍니다.',
    contact: '연락은 잔잔하지만 진심이 담겨 있어요.',
    caution: '속마음을 늦게 말해 상대가 헷갈릴 수 있어요.',
  },
};

/** 60갑자 각각의 키워드와 한 줄 요약 (갑자 → 계해) */
const ILJU_TRAITS: { keyword: string; line: string }[] = [
  { keyword: '조용한 시작', line: '말보다 행동으로 시작하고, 한번 시작하면 오래 가는 사람' },
  { keyword: '느린 확신', line: '마음을 정하기까지 오래 걸리지만 정하면 흔들리지 않는 사람' },
  { keyword: '먼저 다가감', line: '호감이 생기면 먼저 움직이는, 추진력 있는 사람' },
  { keyword: '섬세한 설렘', line: '작은 것에 오래 설레고 예쁘게 표현하고 싶은 사람' },
  { keyword: '호기심 많은 관찰자', line: '상대를 탐구하듯 알아가며 마음을 키우는 사람' },
  { keyword: '뜨거운 직진', line: '좋아하면 숨기지 않고 바로 표현하는 사람' },
  { keyword: '밝은 인기', line: '사람들 사이에서 빛나고 좋아하는 사람에게 더 밝아지는 사람' },
  { keyword: '다정한 집착', line: '정이 많아 상대의 하루하루를 다 알고 싶은 사람' },
  { keyword: '시원한 해결사', line: '말보다 문제 해결로 마음을 보여 주는 사람' },
  { keyword: '도도한 기준', line: '쉽게 마음을 열지 않지만 열면 확실한 사람' },
  { keyword: '의리 있는 거리', line: '무뚝뚝해 보이지만 한 사람을 오래 지키는 사람' },
  { keyword: '깊은 포용', line: '상대의 마음을 넓게 품고 천천히 깊어지는 사람' },
  { keyword: '큰물 같은 밀당', line: '넓게 품으면서도 속을 다 보여 주지 않는 사람' },
  { keyword: '눈치 빠른 배려', line: '상대가 말하기 전에 먼저 알아채는 사람' },
  { keyword: '산 같은 안정', line: '표현은 적어도 곁에 있으면 든든한 사람' },
  { keyword: '정원 가꾸기', line: '상대의 생활을 조용히 돌보는 사람' },
  { keyword: '단호한 의리', line: '좋아하는 사람을 향해 곧게 나아가는 사람' },
  { keyword: '세련된 선택', line: '마음에 들면 기준이 분명해지는 사람' },
  { keyword: '넓은 바다', line: '상대를 품지만 자기 세계도 놓치지 않는 사람' },
  { keyword: '조용한 스밈', line: '천천히 스며들어 오래 남는 사람' },
  { keyword: '새벽의 큰 나무', line: '조용히 방향을 정하고 묵묵히 나아가는 사람' },
  { keyword: '겨울 정원의 꽃', line: '느리게 피지만 한번 피면 오래 가는 사람' },
  { keyword: '불꽃 같은 추진', line: '좋아하면 세상에 다 알리고 싶은 사람' },
  { keyword: '촛불 같은 집중', line: '한 사람에게 시선이 오래 머무는 사람' },
  { keyword: '산속의 호기심', line: '안정적이면서도 새로운 것을 함께하고 싶은 사람' },
  { keyword: '정원의 열기', line: '챙기다가 마음이 커지는 사람' },
  { keyword: '칼날의 직진', line: '좋아한다고 정면으로 말하는 사람' },
  { keyword: '보석의 반짝임', line: '자기 기준에 든 사람에게만 빛을 보이는 사람' },
  { keyword: '바다의 깊이', line: '상대의 이야기를 깊이 들어 주는 사람' },
  { keyword: '빗소리 같은 공감', line: '말하지 않은 마음까지 읽는 사람' },
  { keyword: '한낮의 태양', line: '좋아하는 사람 앞에서 더 환해지는 사람' },
  { keyword: '꽃밭의 배려', line: '상대의 취향을 꽃처럼 하나씩 맞춰 가는 사람' },
  { keyword: '불꽃의 자존심', line: '좋아하는 마음도 당당하게 표현하는 사람' },
  { keyword: '촛불의 기준', line: '조용하지만 자기 사람에게는 확실한 사람' },
  { keyword: '산의 책임', line: '좋아하는 사람의 일을 자기 일처럼 하는 사람' },
  { keyword: '정원의 정성', line: '작은 것까지 기억해 챙기는 사람' },
  { keyword: '칼날의 결단', line: '마음을 정하면 빠르게 행동하는 사람' },
  { keyword: '보석의 까다로움', line: '쉽게 마음을 주지 않지만 주면 오래가는 사람' },
  { keyword: '바다의 추진', line: '넓게 품으면서도 결정적인 순간에 먼저 나서는 사람' },
  { keyword: '비의 직감', line: '상대의 기분을 먼저 읽고 맞춰 주는 사람' },
  { keyword: '봄의 시작', line: '새로운 관계를 즐기고 먼저 설레는 사람' },
  { keyword: '풀잎의 인내', line: '천천히 마음을 키우고 쉽게 포기하지 않는 사람' },
  { keyword: '한여름의 열정', line: '좋아하면 온도가 확 올라가는 사람' },
  { keyword: '햇살의 다정함', line: '상대를 따뜻하게 비추는 사람' },
  { keyword: '산등성이의 계획', line: '관계를 현실적으로 설계하는 사람' },
  { keyword: '정원의 완벽', line: '상대에게 좋은 모습을 보이고 싶어 하는 사람' },
  { keyword: '가을 칼날', line: '시원하게 정리하고 확실하게 표현하는 사람' },
  { keyword: '보석의 자존심', line: '자기 기준을 지키면서 좋아하는 사람에게는 유연해지는 사람' },
  { keyword: '깊은 바다의 진심', line: '속을 쉽게 보이지 않지만 한 번은 진심을 말하는 사람' },
  { keyword: '빗줄기의 섬세함', line: '상대의 작은 변화까지 기억하는 사람' },
  { keyword: '큰 나무의 뿌리', line: '겉으로는 조용해도 마음이 깊게 자리한 사람' },
  { keyword: '꽃의 유연함', line: '상대에게 맞춰 가며 관계를 피워내는 사람' },
  { keyword: '태양의 고집', line: '좋아하는 마음을 굽히지 않는 사람' },
  { keyword: '촛불의 다정함', line: '조용히 오래 곁을 지키는 사람' },
  { keyword: '산의 포용', line: '상대를 있는 그대로 받아들이는 사람' },
  { keyword: '정원의 기억', line: '상대의 말을 오래 기억하는 사람' },
  { keyword: '칼날의 시원함', line: '애매하게 두지 않고 분명히 말하는 사람' },
  { keyword: '보석의 정교함', line: '관계의 디테일을 챙기는 사람' },
  { keyword: '바다의 고요', line: '잔잔하지만 깊은 마음을 가진 사람' },
  { keyword: '비의 다정함', line: '상대의 마음을 조용히 적시는 사람' },
];

export interface IljuInfo {
  index: number;
  name: string;
  hanja: string;
  slug: string;
  keyword: string;
  oneLiner: string;
  stem: string;
  branch: string;
  stemImage: string;
  personality: string[];
  love: string[];
  signal: string[];
  contact: string;
  strengths: string[];
  cautions: string[];
  matches: { name: string; reason: string }[];
}

function iljuMatches(index: number) {
  const branch = index % 12;
  const pairs: { name: string; reason: string }[] = [];

  // 육합: 자축 인해 묘술 진유 사신 오미
  const yukhap: Record<number, number> = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  const samhapGroups: number[][] = [
    [2, 6, 10],
    [8, 0, 4],
    [5, 9, 1],
    [11, 3, 7],
  ];

  const partnerBranch = yukhap[branch];
  // 60갑자는 천간과 지지의 음양이 같아야 존재하므로, 육합 지지에 맞는 천간을 고른다.
  let partnerStem = index % 10;
  if (partnerStem % 2 !== partnerBranch % 2) partnerStem = (partnerStem + 1) % 10;
  pairs.push({ name: `${STEMS[partnerStem]}${BRANCHES[partnerBranch]}일주`, reason: '일지 육합' });

  for (const group of samhapGroups) {
    if (group.includes(branch)) {
      const others = group.filter((b) => b !== branch);
      for (const b of others.slice(0, 2)) {
        pairs.push({ name: `${BRANCHES[b]}일지`, reason: '삼합의 기운' });
      }
      break;
    }
  }

  return pairs;
}

let cached: IljuInfo[] | null = null;

export function allIlju(): IljuInfo[] {
  if (cached) return cached;
  cached = ILJU_TRAITS.map((trait, index) => {
    const stem = STEMS[index % 10];
    const branch = BRANCHES[index % 12];
    const sp = STEM_PROFILES[stem];
    const bp = BRANCH_PROFILES[branch];
    return {
      index,
      name: `${stem}${branch}`,
      hanja: `${STEMS_HANJA[index % 10]}${BRANCHES_HANJA[index % 12]}`,
      slug: ILJU_SLUGS[index],
      keyword: trait.keyword,
      oneLiner: trait.line,
      stem,
      branch,
      stemImage: sp.image,
      personality: [sp.personality, bp.personality],
      love: [sp.love, bp.love],
      signal: [sp.signal, bp.signal],
      contact: `${sp.contact} ${bp.contact}`,
      strengths: [sp.strength],
      cautions: [sp.caution, bp.caution],
      matches: iljuMatches(index),
    };
  });
  return cached;
}

export function getIlju(slug: string): IljuInfo | undefined {
  return allIlju().find((i) => i.slug === slug);
}

export function getIljuByIndex(index: number): IljuInfo {
  return allIlju()[((index % 60) + 60) % 60];
}
