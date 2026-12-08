export function getReflectionGalleryEntries(reflectionsMap, { isTeacher = false, myStudentId, sort = 'recent', excludedStudentIds } = {}) {
  const visible = Object.entries(reflectionsMap || {})
    .map(([id, reflection]) => ({ ...reflection, id }))
    .filter((reflection) => excludedStudentIds?.[reflection.authorStudentId] !== true)
    .filter((reflection) => isTeacher || reflection.authorStudentId === myStudentId
      || (reflection.status === 'approved' && !reflection.isPrivate))

  if (sort === 'empathy') {
    const score = (reflection) => Object.values(reflection.empathy || {}).reduce((sum, count) => sum + (count || 0), 0)
    return visible.sort((a, b) => score(b) - score(a))
  }
  return visible.sort((a, b) =>
    (b.approvedAt || b.updatedAt || b.createdAt || 0) - (a.approvedAt || a.updatedAt || a.createdAt || 0))
}
