import { JUDICIAL_PRESET_MAP } from './judicial-case-data.js'

const entries = (map) => Object.entries(map || {}).filter(([, value]) => value && !value.deleted && !value.deletedAt && value.status !== 'deleted')
const short = (value, length = 110) => {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  return text.length > length ? `${text.slice(0, length)}…` : text
}
const amount = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null
const money = (value) => `${(Math.round(value * 10) / 10).toLocaleString('ko-KR')}억 원`
const row = (label, text) => ({ label, text })
const result = (rows, next) => ({ rows, next })
const outcome = { guilty: '유죄', notGuilty: '무죄', not_guilty: '무죄', innocent: '무죄' }

// 저장된 학급 결과만 읽는다. 개인 기록의 게시 제외 설정은 역사적 의결 결과를 바꾸지 않는다.
export function buildJourneyDecisions({ data = {}, roomData = {}, config = {}, groups = {} } = {}) {
  roomData = roomData || {}
  config = config || {}
  groups = groups || {}
  const decisions = {}
  const groupName = (id) => short(groups[id]?.name, 40) || '모둠'
  const coreIssue = short(roomData.coreIssue)
  if (coreIssue) decisions.p1 = result([row('최우선 과제', coreIssue)], '두 번째 여정 · 이 문제를 해결할 대표를 선거로 뽑아요.')

  const candidates = entries(data.candidates)
  const candidateName = (id) => short(data.candidates?.[id]?.leaderNickname || data.candidates?.[id]?.candidateName, 40) || groupName(id)
  if (candidates.length) {
    const rows = [row('출마한 후보', candidates.map(([id]) => candidateName(id)).join(' · '))]
    if (roomData.electionStatus === 'ended') {
      const counts = Object.fromEntries(candidates.map(([id]) => [id, 0]))
      for (const [, vote] of entries(data.electionVotes)) {
        if (Object.hasOwn(counts, vote.candidateGroupId)) counts[vote.candidateGroupId]++
      }
      const official = candidates.filter(([id]) => Number(groups[id]?.rank) === 1)
      const legacyWinner = roomData.election?.winnerGroupId
      const max = Math.max(...Object.values(counts))
      const leaders = candidates.filter(([id]) => counts[id] === max)
      const winnerId = official.length === 1 ? official[0][0]
        : legacyWinner && Object.hasOwn(counts, legacyWinner) ? legacyWinner
          : max > 0 && leaders.length === 1 ? leaders[0][0] : null
      rows.push(row('당선 결과', winnerId ? `${candidateName(winnerId)} 당선 · ${counts[winnerId]}표`
        : max > 0 && leaders.length > 1 ? '동률 · 최종 당선 결과 확인 중' : '최종 당선 결과 확인 중'))
    } else rows.push(row('선거 진행', '아직 당선 결과가 확정되지 않았어요.'))
    decisions.p2 = result(rows, '세 번째 여정 · 대표와 함께 문제 해결에 필요한 법을 만들어요.')
  }

  const bills = entries(data.bills)
  if (bills.length) {
    const passed = bills.filter(([, bill]) => bill.status === 'passed')
    const rejected = bills.filter(([, bill]) => bill.status === 'rejected')
    const pending = bills.length - passed.length - rejected.length
    decisions['p3-leg'] = result([
      row('법안 의결', `${bills.length}개 법안 중 가결 ${passed.length}개 · 부결 ${rejected.length}개${pending ? ` · 심의 중 ${pending}개` : ''}`),
      ...bills.map(([, bill]) => row(bill.status === 'passed' ? '가결된 법' : bill.status === 'rejected' ? '부결된 법안' : '심의 중인 법안', short(bill.title) || '제목 없는 법안')),
    ], '행정부로 · 가결된 법을 실행할 시행령과 예산으로 구체화해요.')
  }

  const policies = entries(data.policies)
  if (policies.length) {
    const final = policies.filter(([, policy]) => policy.status === 'final' && !policy.rejected)
    let total = 0
    let knownBudgets = 0
    const rows = final.map(([id, policy]) => {
      const unit = entries(config.branchConfig?.executive?.units).find(([, unit]) => unit.groupId === id)?.[1]
      const content = data.branchDrafts?.[policy.branchUnitId || unit?.unitId || id]?.finalDoc?.content || {}
      const fields = { ...content.policyFields, ...policy.policyFields }
      const law = short(data.bills?.[fields.linkedBillId]?.title || fields.linkedBillTitle, 60)
      const decree = short(fields.ordinance || policy.ordinance || policy.decree || fields.content)
      const items = policy.budgetItems ?? content.budgetItems
      const itemAmounts = entries(items).map(([, item]) => amount(item.amount ?? item.total))
      const budget = amount(policy.finalBudget) ?? amount(policy.requestedBudget) ?? amount(content.requestedBudget)
        ?? (itemAmounts.length && itemAmounts.every((n) => n !== null) ? itemAmounts.reduce((sum, n) => sum + n, 0) : null)
      if (budget !== null) { total += budget; knownBudgets++ }
      const itemNames = entries(items).map(([, item]) => short(item.title || item.name, 25)).filter(Boolean).join(' · ')
      return row(short(policy.ministryName, 40) || groupName(id), [
        law ? `근거 법: ${law}` : '근거 법 연결 기록 없음',
        `시행령: ${decree || '내용 기록 없음'}`,
        `확정 예산: ${budget === null ? '금액 기록 없음' : money(budget)}${itemNames ? ` (${short(itemNames, 70)})` : ''}`,
      ].join(' / '))
    })
    rows.unshift(row('정부 결정', `최종 승인 ${final.length}건${policies.length > final.length ? ` · 승인 전 ${policies.length - final.length}건` : ''}${knownBudgets ? ` · ${knownBudgets === final.length ? '확정 예산 합계' : '금액이 기록된 확정 예산 합계'} ${money(total)}` : ''}`))
    decisions['p3-exe'] = result(rows, '사법부로 · 법과 시행령을 사건에 적용하며 재판해요.')
  }

  const judicial = config.branchConfig?.judicial || {}
  const activeId = judicial.activeCase?.id || judicial.activeCaseId
  const caseIds = new Set([...Object.keys(data.verdicts || {}), ...(activeId ? [activeId] : [])].map((id) => id.replace(/^custom:/, '')))
  const caseRows = []
  for (const caseId of caseIds) {
    const normalizedId = caseId.replace(/^custom:/, '')
    const isActive = activeId?.replace(/^custom:/, '') === normalizedId
    const saved = [...entries(data.verdicts?.[normalizedId]), ...entries(data.verdicts?.[`custom:${normalizedId}`])]
    const latest = new Map()
    for (const [id, verdict] of saved) {
      if (!outcome[verdict.decision] || verdict.kind === 'draft') continue
      const groupId = verdict.judgeGroupId || verdict.groupId || id
      const previous = latest.get(groupId)
      const time = (v) => Number(v.createdAt || v.submittedAt || v.updatedAt) || 0
      if (!previous || time(verdict) >= time(previous)) latest.set(groupId, verdict)
    }
    const caseInfo = (isActive && judicial.activeCase) || JUDICIAL_PRESET_MAP[normalizedId]
    if (!latest.size && !isActive) continue
    const session = entries(data.debateSessions).find(([, s]) => s.relatedCaseId?.replace(/^custom:/, '') === normalizedId)?.[1]
    const first = [...latest.values()][0]
    const title = short(caseInfo?.title || session?.caseTitle || session?.title, 70) || '재판 사건'
    const story = short(caseInfo?.summary || caseInfo?.story?.incident || first?.templateData?.facts)
    caseRows.push(row('재판 내용', `${title}${story ? ` · ${story}` : ''}`))
    const laws = entries(caseInfo?.charges).map(([, charge]) => short(charge.law, 60)).filter(Boolean)
    if (laws.length) caseRows.push(row('적용 법', laws.join(' · ')))
    if (!latest.size) caseRows.push(row('판결 진행', '아직 저장된 판결 결과가 없어요.'))
    else {
      const perGroup = !isActive || judicial.workMode !== 'role' || latest.size > 1
      for (const [id, verdict] of latest) {
        const sentence = short(verdict.sentence || verdict.templateData?.order)
        caseRows.push(row(perGroup ? '모둠별 판결' : '판결 결과', `${perGroup ? `${groupName(verdict.judgeGroupId || verdict.groupId || id)} · ` : ''}${outcome[verdict.decision]}${sentence ? ` · ${sentence}` : ''}`))
      }
    }
  }
  if (caseRows.length) decisions['p3-jud'] = result(caseRows, '네 번째 여정 · 결정 과정과 나의 생각을 시사회에서 돌아봐요.')
  return decisions
}
