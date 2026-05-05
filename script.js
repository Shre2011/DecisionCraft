/**
 * DecisionCraft v2 – script.js
 */

/* ── State ── */
const state = { pros: [], cons: [] };
let idCounter = 0;
const uid = () => `i${++idCounter}`;

/* ── DOM refs ── */
const $ = s => document.querySelector(s);
const titleInput   = $('#decision-title');
const charCountEl  = $('#char-count');
const prosList     = $('#pros-list');
const consList     = $('#cons-list');
const addProBtn    = $('#add-pro');
const addConBtn    = $('#add-con');
const analyzeBtn   = $('#analyze-btn');
const saveBtn      = $('#save-btn');
const clearBtn     = $('#clear-btn');
const warningEl    = $('#warning');
const warningMsg   = $('#warning-msg');
const processingEl = $('#processing');
const themeToggle  = $('#theme-toggle');
const sidebarEl    = $('#sidebar');
const sidebarToggle= $('#sidebar-toggle');
const newBtn       = $('#new-btn');
const historyList  = $('#history-list');
const historyEmpty = $('#history-empty-screen');
const historyBadge = $('#history-badge');
const resultsContent=$('#results-content');
const resultsEmpty = $('#results-empty');
const rpScore      = $('#rp-score');
const rpPros       = $('#rp-pros');
const rpCons       = $('#rp-cons');
const rpNet        = $('#rp-net');
const rpVerdict    = $('#rp-verdict');
const rpAnalyze    = $('#rp-analyze');
const gaugeFill    = $('#gauge-fill');
const gaugeLabel   = $('#gauge-label');
const navMeterFill = $('#nav-meter-fill');
const navMeterVal  = $('#nav-meter-val');
const saveFromResults = $('#save-from-results');

/* ── Theme ── */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('dc_theme', t);
}
themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});
applyTheme(localStorage.getItem('dc_theme') || 'light');

/* ── Sidebar toggle ── */
sidebarToggle.addEventListener('click', () => {
  const isMobile = window.innerWidth <= 760;
  if (isMobile) {
    sidebarEl.classList.toggle('open');
  } else {
    sidebarEl.classList.toggle('collapsed');
    $('#workspace').classList.toggle('no-sidebar');
  }
});

/* ── View routing ── */
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));
  $(`#view-${name}`)?.classList.add('active');
  $(`.sidebar-item[data-view="${name}"]`)?.classList.add('active');
  if (window.innerWidth <= 760) sidebarEl.classList.remove('open');
}
document.querySelectorAll('.sidebar-item[data-view]').forEach(btn => {
  btn.addEventListener('click', () => showView(btn.dataset.view));
});
document.querySelectorAll('[data-goto]').forEach(btn => {
  btn.addEventListener('click', () => showView(btn.dataset.goto));
});

/* ── Character counter ── */
titleInput.addEventListener('input', () => {
  charCountEl.textContent = titleInput.value.length;
  liveUpdate();
});

/* ── Build item row ── */
function buildRow(type, item) {
  const row = document.createElement('div');
  row.className = 'item-row';
  row.dataset.id = item.id;

  const inp = document.createElement('input');
  inp.type = 'text';
  inp.className = 'field';
  inp.placeholder = type === 'pro' ? 'e.g. Great pay' : 'e.g. Long hours';
  inp.value = item.text;
  inp.setAttribute('aria-label', `${type} text`);

  const sel = document.createElement('select');
  sel.className = 'weight-select';
  sel.setAttribute('aria-label', 'Weight 1-5');
  for (let w = 1; w <= 5; w++) {
    const o = document.createElement('option');
    o.value = w; o.textContent = `×${w}`;
    if (w === item.weight) o.selected = true;
    sel.appendChild(o);
  }

  const del = document.createElement('button');
  del.className = 'remove-btn'; del.innerHTML = '✕';
  del.setAttribute('aria-label', 'Remove');

  inp.addEventListener('input', () => { item.text = inp.value; liveUpdate(); });
  sel.addEventListener('change', () => { item.weight = +sel.value; liveUpdate(); });
  del.addEventListener('click', () => {
    const arr = type === 'pro' ? state.pros : state.cons;
    arr.splice(arr.findIndex(i => i.id === item.id), 1);
    row.style.cssText = 'opacity:0;transform:translateX(-10px);transition:.18s ease';
    setTimeout(() => { row.remove(); liveUpdate(); }, 180);
  });

  row.append(inp, sel, del);
  return row;
}

/* ── Add item ── */
function addItem(type) {
  const item = { id: uid(), text: '', weight: 1 };
  if (type === 'pro') { state.pros.push(item); prosList.appendChild(buildRow('pro', item)); }
  else { state.cons.push(item); consList.appendChild(buildRow('con', item)); }
  liveUpdate();
  const list = type === 'pro' ? prosList : consList;
  list.querySelectorAll('.item-row input').item(list.querySelectorAll('.item-row').length - 1)?.focus();
}
addProBtn.addEventListener('click', () => addItem('pro'));
addConBtn.addEventListener('click', () => addItem('con'));

/* ── Scoring ── */
function calcScores() {
  const p = state.pros.reduce((s, i) => s + i.weight, 0);
  const c = state.cons.reduce((s, i) => s + i.weight, 0);
  return { p, c, total: p - c };
}

/* ── Live update (badges + right panel + nav meter) ── */
function liveUpdate() {
  const { p, c, total } = calcScores();

  // Badges
  $('#pros-total').textContent = `${p} pts`;
  $('#cons-total').textContent = `${c} pts`;

  // Sidebar stats
  $('#stat-pros').textContent = state.pros.length;
  $('#stat-cons').textContent = state.cons.length;
  $('#stat-score').textContent = total > 0 ? `+${total}` : total;

  // Right panel
  rpPros.textContent = p;
  rpCons.textContent = c;
  rpNet.textContent  = total > 0 ? `+${total}` : total;
  rpScore.textContent = total > 0 ? `+${total}` : total;
  rpScore.style.color = total > 5 ? 'var(--pro)' : total < 0 ? 'var(--con)' : 'var(--warn)';

  // Gauge (semicircle 0–188 stroke-dasharray)
  const tot = p + c || 1;
  const proRatio = p / tot;
  const dash = Math.round(proRatio * 188);
  gaugeFill.setAttribute('stroke-dasharray', `${dash} 188`);
  gaugeFill.setAttribute('stroke', total > 5 ? '#10b981' : total < 0 ? '#ef4444' : '#f59e0b');
  gaugeLabel.textContent = total > 0 ? `+${total}` : `${total}`;

  // Nav meter
  const pct = Math.min(100, Math.max(0, ((total + 25) / 50) * 100));
  navMeterFill.style.width = `${pct}%`;
  navMeterVal.textContent = total > 0 ? `+${total}` : `${total}`;

  // Panel verdict
  const vText = total > 5 ? '✅ Strong Yes' : total >= 0 ? '🤔 Maybe' : '❌ No';
  rpVerdict.querySelector('.rp-verdict-text').textContent =
    (p === 0 && c === 0) ? 'Fill in your decision' : vText;

  hideWarning();
}

/* ── Warnings ── */
function showWarning(msg) {
  warningMsg.textContent = msg;
  warningEl.classList.remove('hidden');
  setTimeout(hideWarning, 3500);
}
function hideWarning() { warningEl.classList.add('hidden'); }

/* ── Toast ── */
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  el.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  $('#toast-container').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2800);
}

/* ── Validate ── */
function validate() {
  const title = titleInput.value.trim();
  if (!title) { showWarning('Enter a decision title first.'); titleInput.focus(); return false; }
  if (state.pros.length === 0 && state.cons.length === 0) { showWarning('Add at least one pro or con.'); return false; }
  if ([...state.pros,...state.cons].some(i => !i.text.trim())) { showWarning('Fill in all item fields.'); return false; }
  return true;
}

/* ── Analyze ── */
function doAnalyze() {
  if (!validate()) return;
  resultsContent.classList.add('hidden');
  resultsEmpty.classList.add('hidden');
  processingEl.classList.remove('hidden');

  setTimeout(() => {
    processingEl.classList.add('hidden');
    renderResults();
    showView('results');
    resultsContent.classList.remove('hidden');
  }, 1100);
}
analyzeBtn.addEventListener('click', doAnalyze);
rpAnalyze.addEventListener('click', doAnalyze);

/* ── Render Results ── */
function renderResults() {
  const { p, c, total } = calcScores();
  const tot = p + c || 1;

  $('#r-pros').textContent = p;
  $('#r-cons').textContent = c;
  $('#r-total').textContent = total > 0 ? `+${total}` : total;
  $('#results-decision-name').textContent = titleInput.value.trim() || '—';

  // Verdict circle
  const circle = $('#verdict-circle');
  if (total > 5)      { circle.style.background='linear-gradient(135deg,#10b981,#059669)'; circle.style.boxShadow='0 6px 24px rgba(16,185,129,.4)'; }
  else if (total >= 0){ circle.style.background='linear-gradient(135deg,#f59e0b,#d97706)'; circle.style.boxShadow='0 6px 24px rgba(245,158,11,.4)'; }
  else                { circle.style.background='linear-gradient(135deg,#ef4444,#dc2626)'; circle.style.boxShadow='0 6px 24px rgba(239,68,68,.4)'; }

  $('#rec-verdict').textContent = total > 5 ? 'Strong Yes ✅' : total >= 0 ? 'Maybe 🤔' : 'No ❌';

  // Bar
  const proPct = Math.round((p / tot) * 100);
  const conPct = 100 - proPct;
  const bp = $('#bar-pro'), bc = $('#bar-con');
  bp.style.width = '0%'; bc.style.width = '0%';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bp.style.width = `${proPct}%`; bc.style.width = `${conPct}%`;
  }));
  $('#pct-pro').textContent = `${proPct}%`;
  $('#pct-con').textContent = `${conPct}%`;

  // Insight
  const ic = $('#insight-card');
  if (total > 5) {
    $('#insight-icon').textContent = '🚀';
    $('#insight-title').textContent = 'Strong Opportunity';
    $('#rec-insight').textContent   = 'This looks like a strong opportunity. The benefits clearly outweigh the risks.';
    ic.style.borderLeftColor = 'var(--pro)';
  } else if (total >= 0) {
    $('#insight-icon').textContent = '⚖️';
    $('#insight-title').textContent = 'Needs Careful Thought';
    $('#rec-insight').textContent   = 'This decision is balanced. Take more time to evaluate or gather more information.';
    ic.style.borderLeftColor = 'var(--warn)';
  } else {
    $('#insight-icon').textContent = '⚠️';
    $('#insight-title').textContent = 'Risks Outweigh Benefits';
    $('#rec-insight').textContent   = 'The downsides appear to outweigh the benefits. Consider alternatives.';
    ic.style.borderLeftColor = 'var(--con)';
  }
}

/* ── Save ── */
function saveDecision() {
  if (!validate()) return;
  const { p, c, total } = calcScores();
  const entry = {
    id: Date.now(),
    title: titleInput.value.trim(),
    total, p, c,
    pros: JSON.parse(JSON.stringify(state.pros)),
    cons: JSON.parse(JSON.stringify(state.cons)),
    timestamp: new Date().toLocaleString(),
  };
  const hist = loadHistory();
  hist.unshift(entry);
  localStorage.setItem('dc_history', JSON.stringify(hist));
  renderHistory();
  toast('Decision saved!', 'success');
}
saveBtn.addEventListener('click', saveDecision);
saveFromResults?.addEventListener('click', saveDecision);

/* ── Clear All ── */
clearBtn.addEventListener('click', () => {
  if (!confirm('Clear everything?')) return;
  titleInput.value = ''; charCountEl.textContent = '0';
  state.pros = []; state.cons = [];
  prosList.innerHTML = ''; consList.innerHTML = '';
  resultsContent.classList.add('hidden');
  resultsEmpty.classList.remove('hidden');
  hideWarning(); liveUpdate();
  showView('editor');
  toast('Cleared!', 'info');
});

/* ── New button ── */
newBtn.addEventListener('click', () => clearBtn.click());

/* ── History ── */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('dc_history')) || []; } catch { return []; }
}
function renderHistory() {
  const hist = loadHistory();
  historyBadge.textContent = hist.length;
  historyList.querySelectorAll('.hist-card').forEach(el => el.remove());

  if (hist.length === 0) {
    historyEmpty.classList.remove('hidden');
    historyList.classList.add('hidden');
    return;
  }
  historyEmpty.classList.add('hidden');
  historyList.classList.remove('hidden');

  hist.forEach(e => {
    const card = document.createElement('div');
    card.className = 'hist-card';
    card.tabIndex = 0;
    card.setAttribute('role','button');
    card.setAttribute('aria-label', `Load: ${e.title}`);
    const icon = e.total > 5 ? '✅' : e.total < 0 ? '❌' : '🤔';
    const badgeCls = e.total > 5 ? 'hist-badge-yes' : e.total < 0 ? 'hist-badge-no' : 'hist-badge-maybe';
    const scoreCls = e.total > 5 ? 'hist-pos' : e.total < 0 ? 'hist-neg' : 'hist-neu';
    const div = document.createElement('div');
    div.innerHTML = `
      <span class="hist-badge ${badgeCls}">${icon}</span>
      <div class="hist-info">
        <div class="hist-title">${esc(e.title)}</div>
        <div class="hist-meta">🕒 ${e.timestamp} · ${e.pros.length} pros, ${e.cons.length} cons</div>
      </div>
      <span class="hist-score ${scoreCls}">${e.total>0?'+':''}${e.total}</span>
    `;
    div.childNodes.forEach(n => card.appendChild(n));
    const load = () => restoreDecision(e);
    card.addEventListener('click', load);
    card.addEventListener('keydown', ev => { if (ev.key==='Enter'||ev.key===' ') load(); });
    historyList.appendChild(card);
  });
}

function restoreDecision(e) {
  titleInput.value = e.title; charCountEl.textContent = e.title.length;
  state.pros = JSON.parse(JSON.stringify(e.pros));
  state.cons = JSON.parse(JSON.stringify(e.cons));
  prosList.innerHTML = ''; consList.innerHTML = '';
  state.pros.forEach(i => prosList.appendChild(buildRow('pro', i)));
  state.cons.forEach(i => consList.appendChild(buildRow('con', i)));
  liveUpdate();
  renderResults();
  resultsContent.classList.remove('hidden');
  resultsEmpty.classList.add('hidden');
  showView('editor');
  toast(`Loaded: ${e.title}`, 'info');
}

$('#clear-history').addEventListener('click', () => {
  if (!confirm('Delete all history?')) return;
  localStorage.removeItem('dc_history');
  renderHistory();
  toast('History cleared', 'info');
});

/* ── Escape HTML ── */
function esc(s) {
  const d = document.createElement('div'); d.textContent = s; return d.innerHTML;
}

/* ── Init ── */
function init() {
  addItem('pro');
  addItem('con');
  renderHistory();
  liveUpdate();
  // Show results empty state
  resultsEmpty?.classList.remove('hidden');
}
init();
