import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import { initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getFirestore, collection, getDocsFromServer } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import { firebaseConfig } from '../shared/firebase-config.js';
import { summarize, groupResponses, variants } from './model.mjs';

const app = initializeApp(firebaseConfig, 'research-results');
const auth = initializeAuth(app, {persistence: inMemoryPersistence});
const db = getFirestore(app);
const el = id => document.getElementById(id);
const formatDate = new Intl.DateTimeFormat('ko-KR', {dateStyle:'short', timeStyle:'short', timeZone:'Asia/Seoul'});
let responses = [];

const measures = ['체감 난이도', '소요 시간', '제출 시각 (한국)'];
function submitted(date) {
  return date ? formatDate.format(date.toDate()) : '—';
}
function heading(row, label, scope) {
  const cell = document.createElement('th');
  cell.scope = scope;
  cell.textContent = label;
  row.append(cell);
  return cell;
}
function showColumns(columns) {
  const head = el('columns');
  head.replaceChildren();
  const titles = head.insertRow(), metrics = head.insertRow();
  for (const label of ['참여자', '화면']) heading(titles, label, 'col').rowSpan = 2;
  for (const title of columns.values()) {
    heading(titles, title, 'colgroup').colSpan = measures.length;
    for (const label of measures) heading(metrics, label, 'col');
  }
}
function detailPanel(group, columns) {
  const panel = document.createElement('dl');
  panel.className = 'answers';
  for (const [id,title] of columns) {
    for (const row of group.tasks.get(id) || []) {
      const name = document.createElement('dt'), value = document.createElement('dd');
      name.textContent = title + ' · ' + submitted(row.completedAt);
      value.textContent = [row.answer,
        row.nonUseReason && '찜 미사용 이유: ' + row.nonUseReason,
        row.facility && [row.facility, row.taskDate, row.taskTime].filter(Boolean).join(' · ')
      ].filter(Boolean).join('\n');
      panel.append(name, value);
    }
  }
  return panel;
}
function showTable() {
  const selected = el('variant').value;
  const filtered = responses.filter(row => !selected || row.variant === selected);
  const {columns, groups} = groupResponses(filtered);
  showColumns(columns);
  const body = el('rows');
  body.replaceChildren();
  for (const group of groups) {
    const summary = body.insertRow();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'disclosure';
    button.textContent = group.participantId;
    button.setAttribute('aria-label', group.participantId + ' ' + variants[group.variant] + ' 상세 응답');
    button.setAttribute('aria-expanded', 'false');
    heading(summary, '', 'row').append(button);
    summary.insertCell().textContent = variants[group.variant];
    for (const id of columns.keys()) {
      const entries = group.tasks.get(id) || [];
      const values = entries.map(row => [
        row.difficulty == null ? '—' : row.difficulty + '점',
        row.elapsedSeconds == null ? '—' : row.elapsedSeconds + '초',
        submitted(row.completedAt)
      ]);
      for (let i = 0; i < measures.length; i++) {
        summary.insertCell().textContent = values.map(value => value[i]).join('\n') || '—';
      }
    }
    const details = body.insertRow();
    details.hidden = true;
    details.id = 'answers-' + summary.rowIndex;
    button.setAttribute('aria-controls', details.id);
    const cell = details.insertCell();
    cell.colSpan = 2 + measures.length * columns.size;
    button.onclick = () => {
      if (!cell.firstChild) cell.append(detailPanel(group, columns));
      details.hidden = !details.hidden;
      button.setAttribute('aria-expanded', String(!details.hidden));
    };
  }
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
