import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import { initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getFirestore, collection, getDocsFromServer } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import { firebaseConfig } from '../shared/firebase-config.js';
import { summarize, tasks, variants } from './model.mjs';

const app = initializeApp(firebaseConfig, 'research-results');
const auth = initializeAuth(app, {persistence: inMemoryPersistence});
const db = getFirestore(app);
const el = id => document.getElementById(id);
const formatDate = new Intl.DateTimeFormat('ko-KR', {dateStyle:'short', timeStyle:'short', timeZone:'Asia/Seoul'});
let responses = [];

function showTable() {
  const filtered = responses.filter(row => !el('variant').value || row.variant === el('variant').value);
  el('rows').replaceChildren(...filtered.map(row => {
    const tr = document.createElement('tr');
    const scenario = [row.facility, row.taskTime].filter(Boolean).join(' · ');
    const date = row.completedAt?.toDate();
    const cells = [row.participantId, variants[row.variant], [tasks[row.taskId] || row.taskId, scenario].filter(Boolean).join(' · '),
      [row.answer, row.nonUseReason && '찜 미사용 이유: ' + row.nonUseReason].filter(Boolean).join('\n'),
      row.difficulty == null ? '—' : row.difficulty + '점', row.elapsedSeconds == null ? '—' : row.elapsedSeconds + '초',
      date ? formatDate.format(date) : '—'];
    for (const value of cells) tr.insertCell().textContent = value;
    return tr;
  }));
  el('empty').hidden = filtered.length > 0;
}
function showSummary() {
  const original = summarize(responses, 'original'), improved = summarize(responses, 'improved');
  const metrics = [['기존안 응답자 수',original.count+'명'],['개선안 응답자 수',improved.count+'명'],
    ['기존안 평균 점수',original.mean ? original.mean+'점' : '—'],['개선안 평균 점수',improved.mean ? improved.mean+'점' : '—']];
  el('summary').replaceChildren(...metrics.map(([title,value]) => {
    const card = document.createElement('div'), score = document.createElement('strong');
    card.className = 'card'; card.textContent = title; score.textContent = value; card.append(score); return card;
  }));
}
el('login').onsubmit = async event => {
  event.preventDefault();
  const button = event.target.querySelector('button');
  button.disabled = true;
  el('notice').textContent = '권한을 확인하고 응답을 불러오는 중입니다.';
  try {
    await signInWithEmailAndPassword(auth, 'ux-results@hongik-library-ux-test.invalid', el('key').value.trim());
    el('key').value = '';
    const snapshot = await getDocsFromServer(collection(db,'uxTaskResponses'));
    responses = snapshot.docs.map(doc => doc.data()).sort((a,b) =>
      a.participantId.localeCompare(b.participantId) || b.variant.localeCompare(a.variant) ||
      a.completedAt.toMillis() - b.completedAt.toMillis());
    showSummary(); showTable();
    el('login').hidden = true; el('dashboard').hidden = false; el('notice').textContent = '';
  } catch (error) {
    await signOut(auth);
    el('notice').textContent = error.code === 'permission-denied' ? '이 계정에 결과 조회 권한이 없습니다.' :
      error.code === 'auth/network-request-failed' || error.code === 'unavailable' ? '연결을 확인한 뒤 다시 시도해 주세요.' :
      '로그인하지 못했습니다. 전용 아이디와 계정 설정을 확인해 주세요.';
  } finally { button.disabled = false; }
};
el('variant').onchange = showTable;
el('logout').onclick = async () => {
  el('dashboard').hidden = true;
  responses = []; el('summary').replaceChildren(); el('rows').replaceChildren(); el('variant').value = '';
  await signOut(auth);
  el('login').hidden = false; el('key').focus();
};
