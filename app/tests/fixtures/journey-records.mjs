const at = Date.UTC(2026, 4, 12, 1)
export const students = {
  s1: { number: 1, nickname: '시민하나', groupId: 'new', journeyRatings: { phase1_essay_a: 5 } },
  s2: { number: 2, nickname: '시민둘', groupId: 'other' },
}
export const groups = {
  old: { name: '이전 모둠', members: {} },
  new: { name: '새 모둠', members: { s1: true } },
  other: { name: '다른 모둠', members: { s2: true } },
}
export const config = { countryName: '함께민국', branchConfig: {
  legislative: { units: [{ unitId: 'leg1', groupId: 'old' }] },
  executive: { units: [{ unitId: 'exe1', groupId: 'new' }] },
} }
export const data = {
  groupHistory: { s1: { h: { from: 'old', to: 'new', cutoff: 32 } } },
  essays: {
    a: { authorStudentId: 's1', title: '함께 정하는 규칙', claim: '시민의 의견을 들어야 한다.', evidence: '모두에게 참여 기회가 필요하다.', impact: '함께 해결하자.', createdAt: at },
    evil: { authorStudentId: 's1', title: '<img src=x onerror="window.__injected=1">', claim: '<script>window.__injected=2</script>', createdAt: at + 1 },
    other: { authorStudentId: 's2', title: '다른 학생의 주장글', claim: '다른 학생 원문', createdAt: at },
    deleted: { authorStudentId: 's1', claim: '삭제 글 비밀', status: 'deleted' },
  },
  candidateSupportStatements: { s: { authorStudentId: 's1', title: '지지하는 이유', claim: '후보의 공약을 지지한다.', evidence: '토론에서 근거를 제시했다.', impact: '투표에 참여하자.', createdAt: at + 1000 } },
  branchDrafts: {
    exe1: { memberNotes: { s1: { text: '내가 정리한 예산 자료', updatedAt: at + 2000 } },
      sections: { purpose: { authorStudentId: 's1', content: { policyFields: { text: '내가 쓴 시행령 초안' }, budgetItems: [{ title: '환경 교육', amount: 3, note: '교실 수 기준' }] }, updatedAt: at + 3000 } },
      finalDoc: { content: { policyFields: { title: '우리 정책', ordinance: '환경 교육을 실시한다.' }, budgetItems: [{ title: '교육 예산', amount: 3 }] }, updatedAt: at + 4000 } },
    'jud-old': { sections: { argument: { authorStudentId: 's1', content: '예전에 쓴 변론 초안', updatedAt: at + 5000 } } },
  },
  bills: {
    b: { proposerGroupId: 'old', title: '환경 보호 법안', body: '우리 모둠이 함께 만든 법안 원문', status: 'passed', createdAt: at + 6000 },
    wrong: { proposerGroupId: 'new', title: '이동 전 다른 모둠의 법안', body: '잘못 포함되면 안 됨' },
  },
  verdicts: { case1: { v1: { judgeGroupId: 'new', body: '첫 사건 판결', decision: 'guilty', createdAt: at + 7000 } }, case2: { v2: { judgeGroupId: 'new', body: '두 번째 사건 판결', decision: 'innocent', createdAt: at + 8000 } } },
  judicialIssues: { case1: { s1: { studentId: 's1', body: '증거를 비교한 개인 메모', at: at + 9000 }, s2: { studentId: 's2', body: '다른 학생 메모' } } },
  polls: {
    phase1_poll1: { question: '무엇이 중요할까?', options: ['참여', '관심'], votes: { s1: { optionId: 'opt_0', at }, s2: { optionId: 'opt_1', at } } },
    phase3_poll2: { phase: 3, branch: 'executive', question: '예산 의견', options: { agree: { label: '확대' }, reduce: { label: '축소' } }, votes: { s1: { optionId: 'agree', at } } },
    coreIssue: { votes: { s1: { optionId: '환경', at } } },
    reasons: { phase1_poll1: { s1: '모두의 목소리가 필요해서' }, phase2_missing: { s1: '투표함 없이 남은 이유' } },
  },
  electionVotes: { s1: { candidateGroupId: 'old', at }, s2: { candidateGroupId: 'new', at } },
  candidates: { old: { leaderStudentId: 's2', leaderNickname: '후보둘', pamphlet: '출마 선언 원문', pledges: ['공약 하나', '공약 둘'], registeredAt: at } },
  billVotes: { b: { s1: { choice: 'yes', at }, s2: 'con' } },
  juryVotes: { case1: { s1: 'pro', s2: { choice: 'innocent', at } } },
  debateSessions: { d: { title: '환경 정책 토론', phase: 3, type: 'multi_party', proStudents: { s1: true },
    stancePoll: { pre: { votes: { s1: { option: '찬성', votedAt: at, reason: '토론 전 이유' } } }, post: { votes: { s1: { option: '반대', votedAt: at + 10000, reason: '토론 후에는 생각이 바뀌었다.' } } } },
    prepCards: { c: { studentId: 's1', isEvaluatorCard: true, evalViewpoint: '타당성을 본다.', evalCriteria: '근거를 살핀다.', updatedAt: at } },
    scripts: { pro: { body: '함께 작성한 토론 대본', lastAuthor: '다른 작성자', updatedAt: at } },
    finalEvaluations: { s1: { content: '최종 평가 원문', savedAt: at } },
  } },
  comments: { c: { authorStudentId: 's1', parentId: 'parent', targetType: 'bill', targetId: 'b', body: '내가 쓴 답글', createdAt: at } },
  reflections: {
    old: { authorStudentId: 's1', title: '이전 정리글', finalEssay: '처음 쓴 생각', createdAt: at },
    final: { authorStudentId: 's1', title: '시민으로 성장한 나', finalEssay: '마지막 정리글 원문\n함께 결정하는 경험을 했다.', isPrivate: true, status: 'pending', createdAt: at, updatedAt: at + 20000 },
    other: { authorStudentId: 's2', title: '다른 학생 비공개 글', finalEssay: '다른 학생의 비공개 원문', isPrivate: true, createdAt: at },
  },
  finaleConfig: { customMessage: '함께 만든 나라를 기억해 주세요.\n선생님의 마무리 메시지' },
}
