export const homePath = '/'
export const settingsPath = '/settings/'
export const subjectRoute = '/subjects/:subjectId'
export const lectureRoute = subjectRoute + '/topics/:lectureId'
export const sectionRoute = subjectRoute + '/sections/:sectionId'
export const trainingRoute = subjectRoute + '/training'
export const examRoute = subjectRoute + '/exam'
export const statisticsRoute = subjectRoute + '/statistics'

export function subjectPath(subjectId: string) {
  return '/subjects/' + encodeURIComponent(subjectId) + '/'
}

export function lecturePath(subjectId: string, lectureId: string) {
  return subjectPath(subjectId) + 'topics/' + encodeURIComponent(lectureId) + '/'
}

export function sectionPath(subjectId: string, sectionId: string) {
  return subjectPath(subjectId) + 'sections/' + encodeURIComponent(sectionId) + '/'
}

export function trainingPath(subjectId: string) {
  return subjectPath(subjectId) + 'training/'
}
export function examPath(subjectId: string) {
  return subjectPath(subjectId) + 'exam/'
}
export function statisticsPath(subjectId: string) {
  return subjectPath(subjectId) + 'statistics/'
}
