export const variants = {original:'기존안', improved:'개선안'};
export function summarize(rows, variant) {
  const selected = rows.filter(row => row.variant === variant);
  const scores = selected.map(row => row.difficulty).filter(n => Number.isInteger(n) && n >= 1 && n <= 5);
  return {
    count: new Set(selected.map(row => row.participantId)).size,
    mean: scores.length ? (scores.reduce((sum, n) => sum + n, 0) / scores.length).toFixed(2) : null
  };
}
export const tasks = {
  'library-device-v2':'접속 기기',
  'library-hours-today-v1':'운영시간 확인',
  'library-hours-access-facility-v2':'시설 운영시간',
  'library-hours-access-facility-v3':'시설 운영시간',
  'library-loan-status-v1':'대출 상태',
  'library-revisit-books-v1':'도서 다시 찾기',
  'library-bookmark-v1':'도서 찜하기',
  'library-heidegger-record-v2':'하이데거',
  'library-ca-record-v2':'디자인 매거진 CA',
  'library-record-method-v2':'도서 기록 방법'
};
