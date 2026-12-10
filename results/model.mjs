export const variants = {original:'기존안', improved:'개선안'};
export function summarize(rows, variant) {
  const selected = rows.filter(row => row.variant === variant);
  const scores = selected.map(row => row.difficulty).filter(n => Number.isInteger(n) && n >= 1 && n <= 5);
  return {
    count: new Set(selected.map(row => row.participantId)).size,
    mean: scores.length ? (scores.reduce((sum, n) => sum + n, 0) / scores.length).toFixed(2) : null
  };
}
// Keep the current questionnaire titles and order in sync with ux-task-panel.js.
export const currentTasks = new Map([
  ['library-device-v2', '접속 환경 확인'],
  ['library-hours-access-facility-v3', '운영시간 확인'],
  ['library-heidegger-record-v2', '도서 정보 확인 · 하이데거'],
  ['library-ca-record-v2', '도서 정보 확인 · 디자인 매거진 CA'],
  ['library-record-method-v2', '기록 방법 확인']
]);
const historicalTitles = {
  'library-hours-today-v1': '운영시간 확인 (v1)',
  'library-hours-access-facility-v2': '운영시간 확인 (v2)',
  'library-loan-status-v1': '대출 상태 확인',
  'library-revisit-books-v1': '도서 재탐색',
  'library-bookmark-v1': '찜하기'
};
export const rowKey = row => row.participantId + '/' + row.variant;
export function firstResponses(rows) {
  const ordered = [...rows].sort((a, b) =>
    a.participantId.localeCompare(b.participantId) || b.variant.localeCompare(a.variant) ||
    a.completedAt.seconds - b.completedAt.seconds ||
    a.completedAt.nanoseconds - b.completedAt.nanoseconds || a.documentId.localeCompare(b.documentId));
  const seen = new Set();
  return ordered.filter(row => {
    const key = rowKey(row) + '/' + row.taskId;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function groupResponses(rows) {
  const columns = new Map(currentTasks);
  const groups = new Map();
  for (const row of rows) {
    const key = rowKey(row);
    if (!groups.has(key)) groups.set(key, {participantId:row.participantId, variant:row.variant, tasks:new Map()});
    const tasks = groups.get(key).tasks;
    tasks.set(row.taskId, row);
    if (!columns.has(row.taskId)) columns.set(row.taskId, historicalTitles[row.taskId] || row.taskId);
  }
  return {columns, groups:groups.values()};
}
