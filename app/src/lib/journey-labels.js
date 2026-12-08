import { DEFAULT_ROLES } from './scaffolding-data.js'

// 저장 키는 그대로 두고, 화면에 표시하는 이름만 바꾼다.
const ACTIVITIES = {
  phase1_slogan: '💬 슬로건', phase1_essay: '📝 주장하는 글', phase1_petition: '📜 국민청원', phase1_poster: '🖼️ 포스터', phase1_article: '📰 시민광장 기사',
  phase2_candidate: '🗳️ 후보 등록·공약', phase2_support: '📣 지지 선언문', phase2_article: '📰 선거 기사', phase2_news: '🔗 뉴스 공유',
  phase3_bill: '🏛️ 입법 법안', phase3_legsec: '✍️ 입법 조항 초안', phase3_executive: '🏢 행정 정책', phase3_policy: '🏢 정책·시행령',
  phase3_exesec: '✍️ 시행령·예산 초안', phase3_judicial: '⚖️ 사법 활동', phase3_verdict: '⚖️ 판결문',
  phase3_jud_script: '🎭 재판 역할 대본', phase3_jud_speecheval: '📋 재판 연설 평가', phase3_article: '📰 국정 기사', phase3_video: '🎬 영상·카드뉴스 공유',
  debate_prep: '📇 토론 준비 카드', debate_final_eval: '⚖️ 토론 종합 평가', debate_poll: '📊 토론 여론조사',
  polls_group: '📊 투표·여론조사', comments_group: '💬 댓글·동료 평가',
  comment: '💬 댓글·동료 평가', reflection: '📝 정리글', essay: '📝 주장하는 글', petition: '📜 국민청원', poster: '🖼️ 포스터',
  election: '🗳️ 선거 투표', electionVote: '🗳️ 선거 투표', candidate: '🗳️ 후보 등록·공약', support: '📣 지지 선언문',
  billvote: '🏛️ 법안 표결', billVote: '🏛️ 법안 표결', juryvote: '⚖️ 배심원 평결', jury: '⚖️ 배심원 평결',
  bill: '🏛️ 입법 법안', policy: '🏢 정책·시행령', judicial: '⚖️ 사법 활동', article: '📰 기사', poll: '📊 여론조사', link: '🔗 공유 자료',
}
const ACTIVITY_PREFIXES = Object.keys(ACTIVITIES).sort((a, b) => b.length - a.length)

export function journeyActivityInfo(storedKey) {
  const value = String(storedKey || '')
  const key = ACTIVITY_PREFIXES.find((prefix) => value === prefix || value.startsWith(`${prefix}_`))
  const phase = Number(value.match(/^phase([1-4])_/)?.[1] || value.match(/_p([1-4])(?:-|$)/)?.[1]) || 0
  const bucket = /^(?:polls_group|comments_group)_p[1-4](?:-(?:leg|exe|jud))?$/.test(value) ? value : key
  return { key: bucket || 'other', label: ACTIVITIES[key] || '함께한 여정 활동', phase }
}

export function journeyMessageText(message) {
  // 예전에 자동 생성한 문구를 교사가 저장한 경우에도 내부 저장 번호를 노출하지 않는다.
  return String(message).replace(/\b(?:comment|reflection|essay|petition|poster|article|poll|bill|phase[1-4]_[a-z_]+)_-[A-Za-z0-9_-]{19}(?![A-Za-z0-9_-])/g,
    (key) => journeyActivityInfo(key).label)
}

export function journeySectionLabel(branch, sectionKey, config, { president = false, authorRole } = {}) {
  const kind = president ? 'executive_president' : branch
  const configured = config?.roles?.[kind] || config?.branchConfig?.[branch]?.roles
  const roles = [...(Array.isArray(configured) ? configured : []), ...(DEFAULT_ROLES[kind] || [])]
  const matches = roles.filter((role) => role?.assignedSection === sectionKey)
  const role = matches.find((item) => item.key === authorRole) || matches[0]
  if (role?.sectionLabel) return role.sectionLabel
  const legacy = { purpose: '목적', definition: '정의·대상', duty: '의무·금지', penalty: '벌칙', argument: '주장·변론', budget: '예산 계획', ordinance: '시행령', facts: '사실관계', issue: '쟁점', reasoning: '판단 근거', order: '판결 주문' }
  if (Object.hasOwn(legacy, sectionKey)) return legacy[sectionKey]
  return branch === 'legislative' ? '법안 조항 초안' : branch === 'executive' ? '시행령·예산 초안' : branch === 'judicial' ? '재판 활동 초안' : '활동 초안'
}

const CHOICES = {
  pro: '찬성', yes: '찬성', con: '반대', no: '반대', agree: '찬성', disagree: '반대',
  supportive: '옹호', critical: '비판', neutral: '중립', abstain: '기권', unsure: '잘 모르겠어요',
  guilty: '유죄', innocent: '무죄', notGuilty: '무죄', not_guilty: '무죄',
  prosecution: '검사', defense: '변호인', judge: '판사', defendant: '피고인', witness: '증인', evaluator: '평가단', none: '미정',
}
export function journeyChoiceLabel(value, fallback = '선택한 항목') {
  if (value && typeof value === 'object') return journeyChoiceLabel(value.option || value.choice || value.optionId, fallback)
  const label = typeof value === 'string' ? value.trim() : ''
  if (!label) return fallback
  if (Object.hasOwn(CHOICES, label)) return CHOICES[label]
  if (/^opt_\d+$/.test(label)) return `선택지 ${Number(label.slice(4)) + 1}`
  // 내부 식별자가 아닌 학생·교사가 작성한 선택지 문구는 원문을 유지한다.
  if (/^[-_][A-Za-z0-9_-]{15,}$|^(?:phase\d|comment|poll|group|bill|debate)[_-]|^[a-z]+(?:_[a-zA-Z0-9]+)+$/.test(label)) return fallback
  return label
}

export function journeyRatingLabel(axis) {
  const labels = { relevance: '공익·정확성', feasibility: '실행·배려', logic: '타당·설득력', accuracy: '정확성', clarity: '명확성', evidence: '근거의 타당성', persuasiveness: '설득력', creativity: '창의성' }
  return Object.hasOwn(labels, axis) ? labels[axis] : '평가 점수'
}
