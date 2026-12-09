import { journeyAttachment, uniqueAttachments } from './journey-attachments.js'
import { journeyChoiceLabel, journeyRatingLabel, journeySectionLabel } from './journey-labels.js'

// 저장된 원문으로 만드는 읽기 전용 학습 기록. 화면과 PDF가 같은 자료를 사용한다.
export const JOURNEY_SOURCES = [
  'essays', 'posters', 'candidates', 'candidateSupportStatements', 'supportStatements',
  'articles', 'branchUnits', 'branchDrafts', 'bills', 'policies', 'links', 'polls',
  'electionVotes', 'billVotes', 'juryVotes', 'debateSessions', 'comments',
  'reflections', 'groupHistory', 'petitions', 'verdicts', 'judicialIssues', 'finaleConfig', 'journalistNewspapers',
]

export const JOURNEY_SECTIONS = [
  { id: 'p1', label: '첫 번째 여정 · 시민광장', color: '#fff8d5' },
  { id: 'p2', label: '두 번째 여정 · 선거', color: '#ffe9e9' },
  { id: 'p3-leg', label: '세 번째 여정 · 입법부', color: '#e5f3ff' },
  { id: 'p3-exe', label: '세 번째 여정 · 행정부', color: '#e4f6ec' },
  { id: 'p3-jud', label: '세 번째 여정 · 사법부', color: '#f1eaff' },
  { id: 'p4', label: '네 번째 여정 · 시사회와 정리', color: '#fce8f2' },
]

export const RECORD_TYPES = {
  slogan: '슬로건', essay: '주장하는 글', petition: '국민청원', poster: '포스터',
  candidate: '후보 등록·공약', support: '지지 선언문', article: '기사',
  draft: '역할별 초안', bill: '법안', policy: '정책·시행령', verdict: '판결문',
  memo: '역할·재판 활동 메모', prep: '토론 준비 카드', script: '토론 대본',
  evaluation: '토론 평가', comment: '댓글·동료 평가', vote: '투표·여론조사',
  link: '공유 자료', reflection: '정리글', cardnews: '개인 카드뉴스', newspaper: '기자단 신문',
}

const entries = (map) => Object.entries(map || {}).filter(([, value]) => value != null)
const values = (map) => entries(map).map(([, value]) => value)
const timeOf = (item) => Number(item?.submittedAt || item?.updatedAt || item?.savedAt || item?.createdAt || item?.registeredAt || item?.at || item?.votedAt) || 0
const authorOf = (item) => item?.authorStudentId || item?.studentId || item?.submitterStudentId || item?.submittedByStudentId || item?.proposerStudentId || item?.leaderStudentId
const join = (...parts) => parts.filter((part) => typeof part === 'string' && part.trim()).join('\n\n')
const text = (value) => typeof value === 'string' ? value : ''
const choiceOf = (vote) => typeof vote === 'string' ? vote : vote?.choice || vote?.option || vote?.optionId || vote?.groupId || ''
const labelOf = (choice) => journeyChoiceLabel(choice, '참여')
const reasonOf = (reason) => typeof reason === 'string' ? reason : text(reason?.body || reason?.reason)
const sectionOf = (phase, branch) => Number(phase) === 3
  ? ({ executive: 'p3-exe', judicial: 'p3-jud' }[branch] || 'p3-leg') : `p${[1, 2, 4].includes(Number(phase)) ? Number(phase) : 1}`
const branchOf = (s) => s?.relatedCaseId || s?.type === 'trial' || /judicial|verdict/.test(s?.sourceStepId || '')
  ? 'judicial' : s?.relatedExecutiveMeeting || s?.type === 'multi_party' || /executive/.test(s?.sourceStepId || '') ? 'executive' : 'legislative'
const phaseOfSession = (s) => Number(s?.phase) || (s?.relatedElectionDebate || /후보|대통령|선거/.test(`${s?.title || ''} ${s?.topic || ''}`) ? 2 : 3)

export function reflectionText(r) {
  if (!r) return ''
  return r.finalEssay || r.body || join(...['p1', 'p2', 'p3'].map((key) =>
    join(r[key]?.main, r[key]?.supportA, r[key]?.supportB))) || join(r.impressive, r.revisit, r.pledge)
}

export function safeRecordUrl(url) {
  if (typeof url !== 'string') return ''
  try {
    const parsed = new URL(url)
    return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : ''
  } catch { return '' }
}

export function recordDate(at) {
  return at ? new Date(at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' }) : '작성 시각 미기록'
}

const FIELD_LABELS = {
  title: '제목', problem: '문제 상황', purpose: '목적', definition: '정의',
  content: '내용', text: '내용', ordinance: '시행령', duty: '의무', penalty: '벌칙',
  target: '대상', method: '방법', effect: '기대 효과', impact: '기대 효과',
  reward: '보상', punishment: '처분', exception: '예외', enforcement: '집행',
  targetCitizens: '대상 시민', support: '지원', evidence: '근거', publicConcern: '시민의 우려',
  publicResponse: '시민 의견에 대한 답변', expectedEffect: '기대 효과', finalMessage: '마지막 제안',
  discussionReflection: '토론 반영 사항', finalScale: '최종 규모', linkedBillTitle: '관련 법안', linkedBillBody: '관련 법안 본문',
}
function fieldsText(fields) {
  return entries(fields).filter(([k, v]) => !/Id$|Url$/.test(k) && typeof v === 'string' && v.trim())
    .map(([k, v]) => `${FIELD_LABELS[k] ? `[${FIELD_LABELS[k]}]\n` : ''}${v}`).join('\n\n')
}
function budgetText(items) {
  return values(items).map((item) => `${item.title || item.name || item.label || '예산 항목'}: ${item.amount ?? item.total ?? item.budget ?? 0}억${item.note ? `\n${item.note}` : ''}`).join('\n')
}
function tally(votes, optionLabel = labelOf) {
  const counts = new Map()
  values(votes).forEach((v) => {
    const key = optionLabel(choiceOf(v))
    counts.set(key, (counts.get(key) || 0) + 1)
  })
  return [...counts].map(([label, count]) => `${label} ${count}표`).join(' · ')
}

export function buildJourneyRecords({ data = {}, students = {}, groups = {}, config = {}, studentId }) {
  if (!studentId || !students[studentId]) return []
  const out = []
  const mine = (item) => authorOf(item) === studentId
  const currentGroups = entries(groups).filter(([, g]) => g?.members?.[studentId]).map(([id]) => id)
  if (students[studentId]?.groupId) currentGroups.push(students[studentId].groupId)
  // 변경 이력이 없는 오래된 학급은 본인이 남긴 모둠 스냅샷으로 보완한다.
  for (const source of ['essays', 'posters', 'articles', 'candidateSupportStatements', 'supportStatements']) {
    values(data[source]).forEach((item) => {
      const gid = item?.groupId || item?.authorGroupId
      if (mine(item) && gid) currentGroups.push(gid)
    })
  }
  entries(data.candidates).forEach(([gid, candidate]) => { if (mine(candidate)) currentGroups.push(candidate.groupId || gid) })
  const history = values(data.groupHistory?.[studentId]).filter((h) => typeof h?.cutoff === 'number').sort((a, b) => a.cutoff - b.cutoff)
  const groupAt = (gid, rank) => {
    if (!gid) return false
    if (!history.length) return currentGroups.includes(gid)
    let group = history[0].from
    history.forEach((h) => { if (rank >= h.cutoff) group = h.to })
    return group === gid
  }
  const add = (id, type, section, item, title, body, extra = {}) => {
    if (item?.status === 'deleted' || item?.deletedByTeacher) return
    out.push({ id, type, section, at: timeOf(item), title: title || RECORD_TYPES[type], body: text(body), ...extra })
  }
  const vote = (id, section, item, title, votes, optionLabel = labelOf, reason = '') => {
    if (item == null) return
    add(id, 'vote', section, item, title,
      join(`내 선택: ${optionLabel(choiceOf(item))}`, reason ? `내가 쓴 이유: ${reason}` : '',
        `전체 참여 ${values(votes).length}명${values(votes).length ? `\n${tally(votes, optionLabel)}` : ''}`))
  }
  entries(groups).forEach(([gid, group]) => entries(group.slogans).forEach(([id, s]) => {
    if (mine(s)) add(`slogan/${gid}/${id}`, 'slogan', 'p1', s, '내가 쓴 슬로건', s.text)
  }))
  entries(data.essays).forEach(([id, e]) => { if (mine(e)) add(`essay/${id}`, 'essay', 'p1', e, e.title,
    join(e.body, e.claim && `[주장]\n${e.claim}`, e.evidence && `[근거]\n${e.evidence}`, e.impact && `[해결 방안·기대 효과]\n${e.impact}`)) })
  entries(data.petitions).forEach(([id, p]) => { if (mine(p)) add(`petition/${id}`, 'petition', 'p1', p, p.title,
    join(p.claim, p.evidence, p.mediaSummary, values(p.hashTags).map((tag) => `#${tag}`).join(' ')), { url: safeRecordUrl(p.mediaUrl), attachments: uniqueAttachments(journeyAttachment('청원 참고 자료', p.mediaUrl)) }) })
  entries(data.posters).forEach(([id, p]) => {
    if (mine(p) || groupAt(p.groupId, 10)) add(`poster/${id}`, 'poster', 'p1', p, p.title || p.slogan || '캠페인 포스터',
      join(p.caption, p.description), { shared: !mine(p), url: safeRecordUrl(p.posterCanvaUrl || p.canvaUrl || p.imageUrl || p.posterUrl), attachments: uniqueAttachments(
        journeyAttachment('캠페인 포스터', p.posterCanvaUrl), journeyAttachment('캠페인 포스터', p.canvaUrl),
        journeyAttachment('포스터 이미지', p.imageUrl, 'image'), journeyAttachment('포스터 이미지', p.posterUrl, 'image')) })
  })
  entries(data.candidates).forEach(([gid, c]) => {
    if (mine(c) || groupAt(c.groupId || gid, 20)) add(`candidate/${gid}`, 'candidate', 'p2', c,
      `${c.leaderNickname || c.candidateName || '우리 모둠'} 후보`, join(c.slogan, c.pamphlet, c.promise,
        ...values(c.pledges).map((p) => typeof p === 'string' ? p : join(p.title, p.body, p.content))), { shared: !mine(c), attachments: uniqueAttachments(
          journeyAttachment('선거 포스터', c.posterCanvaUrl), journeyAttachment('선거 포스터 이미지', c.posterUrl, 'image'),
          journeyAttachment('공약 카드뉴스', c.canvaUrl), journeyAttachment('후보 홍보 영상', c.videoCanvaUrl)) })
  })
  const supports = { ...data.supportStatements, ...data.candidateSupportStatements }
  entries(supports).forEach(([id, s]) => { if (mine(s)) add(`support/${id}`, 'support', 'p2', s, s.title, join(s.content || s.statement, s.claim, s.evidence, s.impact)) })
  entries(data.articles).forEach(([id, a]) => { if (mine(a)) add(`article/${id}`, 'article', sectionOf(a.phase, a.target || branchOf(data.debateSessions?.[a.debateSessionId])), a, a.headline || a.title, a.body || a.content) })
  entries(data.links).forEach(([id, l]) => { if (mine(l)) add(`link/${id}`, 'link', sectionOf(l.phase || (l.type === 'news' ? 2 : 3), l.branch), l, l.title, l.summary, { url: safeRecordUrl(l.url), attachments: uniqueAttachments(journeyAttachment(l.title || '공유 자료', l.url)) }) })

  entries(data.journalistNewspapers).forEach(([gid, paper]) => {
    if (groupAt(paper.groupId || gid, 20) && paper.canvaUrl) add(`newspaper/${gid}`, 'newspaper', 'p2', paper,
      paper.title || '우리 기자단 신문', join(paper.meetingNotes, paper.layoutPlan),
      { shared: true, attachments: uniqueAttachments(journeyAttachment('캔바 신문', paper.canvaUrl)) })
  })

  const bc = config.branchConfig || {}
  const unitMeta = {}
  for (const branch of ['legislative', 'executive', 'judicial']) {
    values(bc[branch]?.units).forEach((unit) => { unitMeta[unit.unitId] = { ...unit, branch } })
  }
  if (bc.executive?.presidentGroupId) unitMeta['exe-president'] = { groupId: bc.executive.presidentGroupId, branch: 'executive' }
  entries(data.branchDrafts).forEach(([unitId, draftData]) => {
      const unit = unitMeta[unitId] || data.branchUnits?.[unitId] || {}
      const branch = unit.branch || unit.type || (/^exe/.test(unitId) ? 'executive' : /^jud/.test(unitId) ? 'judicial' : 'legislative')
      const rank = { legislative: 31, executive: 32, judicial: 33 }[branch] || 31
      const note = draftData.memberNotes?.[studentId]
      if (note?.text) add(`note/${unitId}/${studentId}`, 'memo', sectionOf(3, branch), note, '내 역할 활동 메모', note.text)
      entries(draftData.sections).forEach(([id, s]) => {
        if (!mine(s)) return
        const content = typeof s.content === 'string' ? s.content : join(s.content?.text, fieldsText(s.content?.policyFields), fieldsText(s.content?.decreeFields), budgetText(s.content?.budgetItems))
        if (content) add(`draft/${unitId}/${id}`, 'draft', sectionOf(3, branch), s, `내 초안 · ${journeySectionLabel(branch, id, config, { president: unitId === 'exe-president', authorRole: s.authorRole })}`, content)
      })
      // 공동 작업 초안도 완성본이 없으면 보존한다.
      const draft = draftData.finalDoc
      const hasFinal = branch === 'executive' ? data.policies?.[unit.groupId] : values(data.bills).some((b) => b.proposerGroupId === unit.groupId)
      if (!hasFinal && draft && groupAt(unit.groupId, rank)) add(`final/${unitId}`, branch === 'executive' ? 'policy' : branch === 'judicial' ? 'verdict' : 'bill', sectionOf(3, branch), draft,
        '모둠 최종 초안', join(draft.body, draft.content?.mergedBody, fieldsText(draft.content?.policyFields || draft.policyFields), budgetText(draft.content?.budgetItems || draft.budgetItems)), { shared: true })
  })
  entries(data.bills).forEach(([id, b]) => {
    if (mine(b) || groupAt(b.proposerGroupId, 31)) add(`bill/${id}`, 'bill', 'p3-leg', b, b.title,
      join(b.body, b.status === 'passed' ? '표결 결과: 가결' : b.status === 'rejected' ? '표결 결과: 부결' : '',
        b.voteResult && `찬성 ${b.voteResult.yesCount ?? b.voteResult.yes ?? 0} · 반대 ${b.voteResult.noCount ?? b.voteResult.no ?? 0}`), { shared: !mine(b) })
  })
  entries(data.policies).forEach(([gid, p]) => {
    if (mine(p) || groupAt(p.groupId || gid, 32)) add(`policy/${gid}`, 'policy', 'p3-exe', p, p.policyFields?.title || p.policyName || p.ministryName,
      join(fieldsText(p.policyFields), p.ordinance, p.impact, budgetText(p.budgetItems)), { shared: !mine(p) })
  })
  entries(data.verdicts).forEach(([cid, byCase]) => entries(byCase).forEach(([id, v]) => {
    if (mine(v) || groupAt(v.judgeGroupId || v.groupId, 33)) add(`verdict/${cid}/${id}`, 'verdict', 'p3-jud', v, `판결문 · ${labelOf(v.decision)}`,
      join(v.sentence && `[선고]\n${v.sentence}`, v.body), { shared: !mine(v) })
  }))
  entries(data.judicialIssues).forEach(([cid, byCase]) => entries(byCase).forEach(([id, memo]) => {
    if (mine(memo) || id === studentId || (!authorOf(memo) && groupAt(id, 33))) add(`memo/${cid}/${id}`, 'memo', 'p3-jud', memo, '쟁점·재판 활동 메모', memo.body, { shared: id !== studentId && !mine(memo) })
  }))

  const polls = data.polls || {}
  entries(polls).forEach(([pid, p]) => {
    if (['reasons', 'coreIssue'].includes(pid)) return
    const option = (id) => {
      const idx = Number(String(id).replace('opt_', ''))
      const opt = p.options?.[id] ?? p.options?.[idx]
      return journeyChoiceLabel(typeof opt === 'string' ? opt : opt?.label || id)
    }
    const phase = Number(p.phase) || Number(pid.match(/phase([1-4])/)?.[1]) || 1
    const reason = reasonOf(polls.reasons?.[pid]?.[studentId])
    vote(`poll/${pid}`, sectionOf(phase, p.branch || p.target), p.votes?.[studentId], p.question || p.title || '여론조사', p.votes, option, reason)
    if (!p.votes?.[studentId] && reason) add(`poll-reason/${pid}`, 'vote', sectionOf(phase, p.branch), {}, p.question || '여론조사에 쓴 이유', reason)
  })
  // 투표함이 남아 있지 않아도 학생이 쓴 설문 이유는 보존한다.
  entries(polls.reasons).forEach(([pid, reasons]) => {
    const reason = reasonOf(reasons[studentId])
    if (!polls[pid] && reason) add(`poll-reason/${pid}`, 'vote', sectionOf(Number(pid.match(/phase([1-4])/)?.[1]) || 1), {}, '여론조사에 쓴 이유', reason)
  })
  const core = polls.coreIssue
  vote('core-vote', 'p1', core?.votes?.[studentId], '가장 시급한 문제 투표', core?.votes,
    (id) => groups[id]?.topic || groups[id]?.name || (/[가-힣]/.test(id) ? id : '선택한 의제'))
  const ev = data.electionVotes?.[studentId]
  if (ev) vote('election-vote', 'p2', { ...ev, choice: ev.candidateGroupId || choiceOf(ev) }, '대통령 선거 투표',
    Object.fromEntries(entries(data.electionVotes).map(([id, v]) => [id, { choice: v.candidateGroupId || choiceOf(v) }])),
    (id) => data.candidates?.[id]?.leaderNickname || groups[id]?.name || '후보')
  entries(data.billVotes).forEach(([id, votes]) => vote(`bill-vote/${id}`, 'p3-leg', votes[studentId], `법안 표결 · ${data.bills?.[id]?.title || '법안'}`, votes))
  entries(data.juryVotes).forEach(([id, votes]) => vote(`jury-vote/${id}`, 'p3-jud', votes[studentId], '배심원 평결', votes,
    (choice) => ({ pro: '유죄', con: '무죄' }[choice] || labelOf(choice))))

  entries(data.debateSessions).forEach(([sid, s]) => {
    const section = sectionOf(phaseOfSession(s), branchOf(s))
    const title = s.title || s.topic || '토론'
    for (const [stage, label] of [['pre', '토론 전'], ['post', '토론 후']]) {
      const votes = s.stancePoll?.[stage]?.votes
      vote(`debate-vote/${sid}/${stage}`, section, votes?.[studentId], `${title} · ${label} 여론조사`, votes, labelOf, reasonOf(votes?.[studentId]?.reason))
    }
    entries(s.prepCards).forEach(([id, c]) => {
      if (mine(c)) add(`prep/${sid}/${id}`, 'prep', section, c, `${title} · 준비 카드`,
        join(c.stance && `내 입장: ${journeyChoiceLabel(c.stance)}`, ...[
          ['mainClaim', '주장'], ['evidence', '근거'], ['rebuttal', '반박'], ['counterRebuttal', '예상 반론과 대응'],
          ['evalViewpoint', '핵심 관점'], ['evalCriteria', '평가 기준'], ['evalFocus', '집중할 부분'], ['evalPrediction', '결과 예상'],
        ].map(([key, label]) => c[key] && `[${label}]\n${c[key]}`)))
    })
    const evaluation = s.finalEvaluations?.[studentId]
    if (evaluation) add(`eval/${sid}`, 'evaluation', section, evaluation, `${title} · 종합 평가`, typeof evaluation === 'string' ? evaluation : evaluation.content || evaluation.comment)
    entries(s.speechEvals).forEach(([id, ev]) => {
      const result = ev.results?.[studentId]
      if (result) add(`speech/${sid}/${id}`, 'evaluation', section, result, `${title} · ${journeyChoiceLabel(ev.targetName || ev.speakerName, '연설')} 평가`,
        join(result.comment, values(result.scores).map((n) => `★${n}`).join(' ')))
    })
    entries(s.scripts).forEach(([id, script]) => {
      const member = ({ pro: s.proStudents, con: s.conStudents, evaluator: s.evaluators }[id] || s.extraSides?.[id]?.students)?.[studentId]
      if (mine(script) || member) add(`script/${sid}/${id}`, 'script', section, script, `${title} · 대본`, script.body, { shared: !mine(script) })
    })
  })
  entries(data.comments).forEach(([id, c]) => {
    if (!mine(c)) return
    const source = ({ article: data.articles, poster: data.posters, bill: data.bills, policy: data.policies, reflection: data.reflections, essay: data.essays }[c.targetType] || {})[c.targetId]
    const phase = c.targetType === 'reflection' ? 4 : ['bill', 'policy', 'trial'].includes(c.targetType) ? 3 : Number(source?.phase) || 1
    const branch = ({ bill: 'legislative', policy: 'executive', trial: 'judicial' }[c.targetType]) || source?.target
    add(`comment/${id}`, 'comment', sectionOf(phase, branch), c, `${c.parentId ? '답글' : '댓글'} · ${source?.headline || source?.title || '활동 글'}`,
      join(c.body, entries(c.ratings).map(([axis, n]) => `${journeyRatingLabel(axis)} ★${n}`).join(' · ')))
  })
  entries(data.reflections).forEach(([id, r]) => { if (mine(r)) add(`reflection/${id}`, 'reflection', 'p4', r, r.title || '나의 마지막 정리글', reflectionText(r),
    { url: safeRecordUrl(r.canvaUrl || r.cardNewsUrl), status: r.status, attachments: uniqueAttachments(
      journeyAttachment('나의 카드뉴스', r.canvaUrl), journeyAttachment('나의 카드뉴스', r.cardNewsUrl), journeyAttachment('나의 카드뉴스', r.canvaCardNewsUrl)) }) })
  const cardNews = journeyAttachment('나의 카드뉴스', students[studentId]?.canvaCardNewsUrl)
  if (cardNews && !out.some((record) => record.attachments?.some((attachment) => attachment.url === cardNews.url))) {
    add(`cardnews/${studentId}`, 'cardnews', 'p4', {}, '내가 만든 카드뉴스', '', { attachments: [cardNews] })
  }
  const order = (r) => JOURNEY_SECTIONS.findIndex((s) => s.id === r.section)
  return out.sort((a, b) => order(a) - order(b) || (a.at || Number.MAX_SAFE_INTEGER) - (b.at || Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id))
}

export function latestReflection(records) {
  return records.filter((r) => r.type === 'reflection').sort((a, b) => b.at - a.at || b.id.localeCompare(a.id))[0] || null
}
