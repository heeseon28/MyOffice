// Three pre-loaded offices so visitors can try the service without typing anything.
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD
};

const todo = (ko, en, done = false) => ({ text: { ko, en }, done });

export function buildSamples() {
  return [
    {
      id: 'sample-econ',
      theme: 'peach',
      name: { ko: '경제 팀', en: 'Economics Team' },
      advisor: { name: { ko: '팀장', en: 'Team Leader' }, hair: '#2b2b2b' },
      goal: { ko: '인플레이션을 주제로 한 팀 발표 완성하기', en: 'Finish the team presentation on inflation' },
      deadline: addDays(9),
      preferences: {
        ko: '나는 자료 조사 담당. 회의는 짧게, 역할 분담을 명확하게 해줘.',
        en: 'I am in charge of research. Keep meetings short and roles clear.',
      },
      todos: [
        todo('최근 3년 소비자물가지수(CPI) 자료 찾기', 'Find CPI data for the last 3 years', true),
        todo('기준금리 변화 그래프 만들기', 'Make a chart of policy rate changes'),
        todo('발표 슬라이드 목차 초안 공유하기', 'Share a draft outline of the slides'),
      ],
      whiteboard: [{ ko: '목요일 저녁 7시 팀 회의 (온라인)', en: 'Team meeting Thursday 7 PM (online)' }],
      cabinet: [
        { ko: '역할: 나-자료 조사 / 민준-슬라이드 / 서연-발표', en: 'Roles: me - research / Minjun - slides / Seoyeon - presenting' },
        { ko: '발표 시간 10분, 질의응답 5분', en: '10-minute talk, 5-minute Q&A' },
      ],
      chat: [
        {
          role: 'assistant',
          content: {
            ko: '왔구나! 발표까지 얼마 안 남았어. 자료 조사 진행 상황부터 같이 볼까?',
            en: 'You made it! The presentation is coming up. Shall we check your research progress first?',
          },
        },
      ],
    },
    {
      id: 'sample-lab',
      theme: 'sky',
      name: { ko: '연구실', en: 'Research Lab' },
      advisor: { name: { ko: '선배 연구원', en: 'Senior Researcher' }, hair: '#6b3e26' },
      goal: {
        ko: '배터리 수명 예측 모델을 만들고 졸업연구 보고서 쓰기',
        en: 'Build a battery-life prediction model and write the graduation report',
      },
      deadline: addDays(120),
      preferences: {
        ko: '아침형 인간. 답은 짧게. 파이썬은 초보라서 쉬운 설명이 좋아.',
        en: 'Morning person. Keep answers short. Python beginner, so simple explanations please.',
      },
      todos: [
        todo('공개 배터리 데이터셋 다운로드', 'Download a public battery dataset', true),
        todo('데이터 전처리 코드 작성', 'Write data preprocessing code'),
        todo('랩 미팅 발표 자료 준비', 'Prepare slides for the lab meeting'),
      ],
      whiteboard: [],
      cabinet: [
        { ko: '매주 화요일 오전 10시 랩 미팅', en: 'Lab meeting every Tuesday at 10 AM' },
        { ko: '서버 사용 전 공용 캘린더에 예약하기', en: 'Book the shared calendar before using the server' },
      ],
      chat: [
        {
          role: 'assistant',
          content: {
            ko: '좋은 아침! 이번 주에 뭘 하면 좋을지 물어보면 짧게 정리해 줄게.',
            en: 'Good morning! Ask me what to do this week and I will keep it short.',
          },
        },
      ],
    },
    {
      id: 'sample-study',
      theme: 'lilac',
      name: { ko: '공부방', en: 'Study Room' },
      advisor: { name: { ko: '튜터', en: 'Tutor' }, hair: '#d4a017' },
      goal: { ko: '기말고사 대비: 선형대수, 일반물리', en: 'Prepare for finals: Linear Algebra and General Physics' },
      deadline: addDays(14),
      preferences: {
        ko: '25분 공부 / 5분 휴식(포모도로). 개념보다 문제 풀이 위주. 밤에 집중이 잘 돼.',
        en: 'Pomodoro (25 min study / 5 min break). Problem-solving over theory. I focus best at night.',
      },
      todos: [
        todo('선형대수 3~5장 요약', 'Summarize Linear Algebra chapters 3-5'),
        todo('일반물리 기출문제 1회 풀기', 'Solve one past General Physics exam'),
        todo('오답 노트 정리', 'Organize the wrong-answer notebook'),
      ],
      whiteboard: [],
      cabinet: [{ ko: '선형대수 시험: 12월 22일 / 일반물리: 12월 24일', en: 'Linear Algebra exam: Dec 22 / Physics: Dec 24' }],
      chat: [
        {
          role: 'assistant',
          content: {
            ko: '오늘 밤도 달려볼까? 남은 기간에 맞춰 공부 계획을 짜줄 수 있어.',
            en: 'Ready for another night session? I can plan your studying around the days left.',
          },
        },
      ],
    },
  ];
}
