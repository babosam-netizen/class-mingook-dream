export function isPublicationExcluded(config, studentId) {
  return !!studentId && config?.publicationExcludedStudentIds?.[studentId] === true
}

export function publicationStudents(students, config) {
  return Object.fromEntries(Object.entries(students || {}).filter(([id]) => !isPublicationExcluded(config, id)))
}
