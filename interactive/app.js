// Databricks Learning Path: local interactive lessons.
// Views: '#' = course map, '#<lesson-id>' = that lesson. Progress lives in localStorage
// and can be exported to / imported from a JSON file.
{
const KEY = 'dbx-path-progress-v1';
const $ = id => document.getElementById(id);
const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const app = $('app');

// ---------- storage ----------
const blank = () => ({v: 1, name: '', lessons: {}});
let S = blank();
try { S = clean(JSON.parse(localStorage.getItem(KEY) || 'null')) || blank(); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const ms = (lid, i) => ((S.lessons[lid] ??= {})[i] ??= {});

// Keep only data that fits the known lessons, so an imported file cannot break the page.
function clean(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.lessons !== 'object') return null;
  const out = blank();
  if (typeof raw.name === 'string') out.name = raw.name.trim().slice(0, 40);
  const int = x => Number.isInteger(x) && x >= 0;
  for (const L of LESSONS) {
    const src = raw.lessons[L.id]; if (!src || typeof src !== 'object') continue;
    L.missions.forEach((m, i) => {
      const d = src[i]; if (!d || typeof d !== 'object') return;
      const o = {};
      if (m.type === 'check' && Array.isArray(d.ticked)) o.ticked = [...new Set(d.ticked.filter(x => int(x) && x < m.tasks.length))];
      if (m.type === 'reveal' && Array.isArray(d.seen)) o.seen = [...new Set(d.seen.filter(x => int(x) && x < m.cards.length))];
      if ((m.type === 'mcq' || m.type === 'tf') && d.ans && typeof d.ans === 'object') {
        o.ans = {}; for (const k in d.ans) if (int(+k) && +k < m.items.length && int(d.ans[k])) o.ans[k] = d.ans[k];
      }
      if (m.type === 'order' && Array.isArray(d.seq)) { o.seq = [...new Set(d.seq.filter(x => int(x) && x < m.steps.length))]; o.done = d.done === true && o.seq.every((x, k) => x === k) && o.seq.length === m.steps.length; }
      ((out.lessons[L.id] ??= {})[i] = o);
    });
  }
  return out;
}

const html = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- name ----------
function renderWelcome() {
  document.title = 'Databricks Learning Path';
  app.innerHTML = `
  <main class="band"><div class="wrap"><form class="panel welcome" id="who">
    <h1>Databricks learning path</h1>
    <p class="lede">Climb from SQL basics to Data Engineer Professional. Your progress saves in this browser as you go.</p>
    <label for="nm">What should we call you?</label>
    <div class="row"><input id="nm" name="nm" maxlength="40" autocomplete="given-name" required value="${html(S.name)}">
      <button class="pri">Start</button></div>
  </form></div></main>`;
  $('nm').focus();
  $('who').onsubmit = e => {
    e.preventDefault();
    const n = $('nm').value.trim(); if (!n) return;
    S.name = n.slice(0, 40); save(); route();
  };
}

// ---------- scoring ----------
const answerOf = (m, it) => m.type === 'tf' ? (it.a ? 0 : 1) : it.a;
const optsOf = (m, it) => m.type === 'tf' ? ['True', 'Trap (false)'] : (it.o || m.options);
// Display order for a question's own options (it.o): a stable shuffle seeded by its position,
// so the right answer is not always A or B. Answers are still stored as the original index.
// Shared option lists and True/Trap keep their fixed order.
function order(m, it, seed) {
  const idx = optsOf(m, it).map((_, j) => j);
  if (!it.o) return idx;
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  for (let j = idx.length - 1; j > 0; j--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const r = h % (j + 1);
    [idx[j], idx[r]] = [idx[r], idx[j]];
  }
  return idx;
}
function missionDone(L, i) {
  const m = L.missions[i], d = (S.lessons[L.id] || {})[i] || {};
  if (m.type === 'reveal') return (d.seen || []).length === m.cards.length;
  if (m.type === 'check') return (d.ticked || []).length === m.tasks.length;
  if (m.type === 'order') return !!d.done;
  return Object.keys(d.ans || {}).length === m.items.length;
}
function missionScore(L, i) {
  const m = L.missions[i], d = (S.lessons[L.id] || {})[i] || {};
  if (m.type !== 'mcq' && m.type !== 'tf') return null;
  return {right: m.items.filter((it, k) => d.ans?.[k] === answerOf(m, it)).length, total: m.items.length};
}
function lessonStatus(L) {
  const done = L.missions.filter((_, i) => missionDone(L, i)).length;
  let right = 0, total = 0;
  L.missions.forEach((_, i) => { const s = missionScore(L, i); if (s) { right += s.right; total += s.total; } });
  return {done, of: L.missions.length, complete: done === L.missions.length, right, total};
}
// The learner's own summary of a lesson, built from their answers.
function summary(L) {
  const st = lessonStatus(L);
  let answered = 0; const strong = [], review = [];
  L.missions.forEach((m, i) => {
    const s = missionScore(L, i); if (!s) return;
    const ans = (S.lessons[L.id]?.[i] || {}).ans || {};
    const seen = m.items.filter((_, k) => ans[k] !== undefined).length;
    const missed = m.items.filter((it, k) => ans[k] !== undefined && ans[k] !== answerOf(m, it));
    answered += seen;
    if (missed.length) review.push(`<li><b>${m.title}</b> (${s.right}/${s.total})<ul>${missed.map(it => `<li>${it.q}</li>`).join('')}</ul></li>`);
    else if (seen && seen === s.total) strong.push(m.title);
  });
  if (!answered && !st.done) return '<p>Your summary builds up here as you work through the missions.</p>';
  const left = st.of - st.done;
  let head;
  if (!st.total) head = st.complete ? 'Every step is done.' : `${st.done} of ${st.of} missions done.`;
  else if (st.complete) {
    const pct = Math.round(st.right / st.total * 100);
    head = pct >= 80 ? `${pct}% right (${st.right}/${st.total}). Solid: you can move on.`
      : `${pct}% right (${st.right}/${st.total}), below the 80% bar. Re-read the missions under Review, then reset this lesson and try again.`;
  } else head = `So far ${st.right} of ${answered} answered questions right (${Math.round(st.right / answered * 100)}%). ${left} mission${left === 1 ? '' : 's'} left.`;
  return `<p>${head}</p>`
    + (strong.length ? `<p><b>Strong:</b> ${strong.join(' · ')}</p>` : '')
    + (review.length ? `<p><b>Review:</b></p><ul>${review.join('')}</ul>` : '');
}

// ---------- course map ----------
function renderHub() {
  const all = COURSE.flatMap(g => g.lessons), avail = all.filter(x => byId[x.id]);
  const fin = avail.filter(x => lessonStatus(byId[x.id]).complete).length;
  document.title = 'Databricks Learning Path';
  app.innerHTML = `
  <header class="band"><div class="wrap top">
    <div><h1>Databricks learning path</h1>
      <p class="hello">Hi, ${html(S.name)} · <button class="link" id="rename">Change name</button></p>
      <p class="lede">Climb from SQL basics to Data Engineer Professional. Each lesson is a set of missions; your progress saves in this browser automatically.</p></div>
    <div class="xp"><div><b>${fin}</b> / ${avail.length} lessons finished</div><div class="bar"><i style="width:${avail.length ? fin / avail.length * 100 : 0}%"></i></div>
      ${all.length > avail.length ? `<p class="msg">${all.length - avail.length} more lessons on the map are coming soon.</p>` : ''}</div>
  </div></header>
  <main class="band" style="padding-top:0"><div class="wrap">
    <div class="fig"><svg id="map" role="img" aria-label="Trail map of the six course levels"></svg></div>
    ${COURSE.map(g => `<section class="level" id="lvl-${g.level}"><h2>${g.name}<span>${g.lessons.filter(x => byId[x.id] && lessonStatus(byId[x.id]).complete).length}/${g.lessons.length} done</span></h2>
      <div class="cards">${g.lessons.map(x => {
        const L = byId[x.id];
        if (!L) return `<div class="lesson off"><h3>${x.title}</h3><small>Coming soon</small></div>`;
        const st = lessonStatus(L);
        return `<a class="lesson" href="#${L.id}"><h3>${x.title}</h3><small>${st.complete ? `<span class="st ok">Finished · ${st.right}/${st.total}</span>` : st.done ? `<span class="st">${st.done}/${st.of} missions</span>` : '<span class="st">Start</span>'}</small></a>`;
      }).join('')}</div></section>`).join('')}
    ${tools()}
  </div></main>`;
  const svg = $('map');
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const n = COURSE.length, small = W < 560, pk = [W * .84, H * .14];
    let c = '';
    for (let i = 9; i >= 1; i--) c += `<ellipse cx="${pk[0]}" cy="${pk[1] + i * H * .02}" rx="${W * .1 * i}" ry="${H * .085 * i}" fill="${i % 3 ? 'none' : 'var(--land)'}" fill-opacity=".55" stroke="var(--brown)" stroke-opacity="${i % 3 ? .35 : .6}" stroke-width="${i % 3 ? 1 : 1.6}"/>`;
    const pts = COURSE.map((_, i) => [W * (.1 + .74 * i / (n - 1)), H * (.82 - .68 * i / (n - 1)) + (i % 2 ? -H * .05 : H * .05) * (i && i < n - 1)]);
    let d = `M${pts[0]}`;
    for (let i = 1; i < n; i++) { const p = pts[i - 1], q = pts[i]; d += ` Q${(p[0] + q[0]) / 2 + (i % 2 ? -30 : 30)},${(p[1] + q[1]) / 2} ${q}`; }
    c += `<path d="${d}" fill="none" stroke="var(--mag)" stroke-width="4" stroke-dasharray="10 7" stroke-linecap="round"/>`;
    COURSE.forEach((g, i) => {
      const [x, y] = pts[i], tot = g.lessons.length, dn = g.lessons.filter(l => byId[l.id] && lessonStatus(byId[l.id]).complete).length;
      const r = 17, frac = dn / tot, ly = i % 2 ? y - r - 10 : y + r + 20;
      const label = small ? g.level : `${g.name} · ${dn}/${tot}`;
      c += `<g class="camp" tabindex="0" role="button" data-l="${g.level}" aria-label="${g.name}, ${dn} of ${tot} done">
        <circle cx="${x}" cy="${y}" r="${r}" fill="${frac === 1 ? 'var(--mag)' : 'var(--land)'}" stroke="var(--ink)" stroke-width="2"/>
        ${frac > 0 && frac < 1 ? `<circle cx="${x}" cy="${y}" r="${r - 6}" fill="none" stroke="var(--mag)" stroke-width="6" pathLength="100" stroke-dasharray="${frac * 100} 100" transform="rotate(-90 ${x} ${y})"/>` : ''}
        <text x="${Math.min(Math.max(x, 70), W - 70)}" y="${ly}" text-anchor="middle">${label}</text></g>`;
    });
    svg.innerHTML = c;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg);
  const go = e => { const g = e.target.closest('.camp'); if (g) $('lvl-' + g.dataset.l).scrollIntoView({behavior: 'smooth'}); };
  svg.addEventListener('click', go);
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
}

function tools(L) {
  return `<section class="foot" style="margin-top:28px">
    <h2>${L ? 'Your summary' : 'Your progress file'}</h2>
    <div id="sum">${L ? summary(L) : '<p>Progress saves automatically in this browser. Export a file only to back it up or to carry it to another computer or browser, then import it there.</p>'}</div>
    <div class="row">
      ${L ? '<button id="resetL">Reset this lesson</button>' : ''}
      <button id="exp">Export progress</button>
      <label class="btn">Import progress<input type="file" id="imp" accept=".json,application/json"></label>
      ${L ? '' : '<button id="resetAll">Reset all progress</button>'}
      <span class="msg" id="tmsg" aria-live="polite"></span></div></section>`;
}

// ---------- lesson ----------
function renderLesson(L) {
  document.title = L.title;
  app.innerHTML = `
  <header class="band"><div class="wrap top">
    <div><a class="back" href="#">← Course map</a><h1>${L.title}</h1><p class="lede">${L.intro || ''}</p></div>
    <div class="xp" aria-live="polite" id="xp"></div>
  </div></header>
  <main class="band" style="padding-top:0"><div class="wrap">
    ${L.missions.map((_, i) => `<section class="panel" id="m${i}"></section>`).join('')}
    ${L.summary ? '<section class="panel recap" id="recap"></section>' : ''}
    ${tools(L)}
  </div></main>`;
  L.missions.forEach((_, i) => renderMission(L, i));
  progress(L);
  app.onclick = e => onLessonClick(L, e);
}

function progress(L) {
  const st = lessonStatus(L);
  $('xp').innerHTML = `<div><b>${st.done}</b> / ${st.of} missions done</div><div class="bar"><i style="width:${st.done / st.of * 100}%"></i></div>`;
  const sum = $('sum'); if (sum) sum.innerHTML = summary(L);
  const rc = $('recap');
  if (rc) {
    rc.innerHTML = st.complete
      ? `<div class="mhead"><h2>Module recap</h2><span class="done">Unlocked</span></div><p class="hint">Everything this module teaches, in one place. Rewrite it in your own words.</p>${L.summary}`
      : `<div class="mhead"><h2>Module recap</h2></div><p class="hint">Finish all ${st.of} missions to unlock the full recap of this module (${st.done}/${st.of} done).</p>`;
    terms(rc);
  }
}

function renderMission(L, i) {
  const m = L.missions[i], d = ms(L.id, i), el = $('m' + i);
  const s = missionScore(L, i), done = missionDone(L, i);
  let body = '';
  if (m.type === 'reveal') {
    const seen = d.seen || [], cur = d.cur ?? -1;
    body = `<div class="reveal">${m.cards.map((c, k) => `<button class="${seen.includes(k) ? 'seen' : ''}" data-act="open" data-k="${k}" aria-pressed="${k === cur}"><small class="msg">${c.label}${seen.includes(k) ? ' · seen' : ''}</small>${c.title}</button>`).join('')}</div>
      ${cur >= 0 ? `<div class="card detail"><h3>${m.cards[cur].label}: ${m.cards[cur].title}</h3><dl>${Object.entries(m.cards[cur].rows).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>` : ''}`;
  } else if (m.type === 'check') {
    const tk = d.ticked || [];
    body = `<div class="checks">${m.tasks.map((t, k) => `<div class="task ${tk.includes(k) ? 'on' : ''}"><button data-act="tick" data-k="${k}" aria-pressed="${tk.includes(k)}">${tk.includes(k) ? '✓ Done' : 'Mark done'}</button><div><b>${t.title}</b>${t.how ? `<div class="how">${t.how}</div>` : ''}</div></div>`).join('')}</div>`;
  } else if (m.type === 'order') {
    const seq = d.seq || [], n = m.steps.length;
    const pool = m.steps.map((_, k) => k).sort((a, b) => (a * 5 + 2) % n - (b * 5 + 2) % n || a - b).filter(k => !seq.includes(k));
    body = `<div class="seq">${m.steps.map((_, k) => seq[k] === undefined ? '<div class="slot"></div>' :
        `<div class="slot"><button class="${d.done ? 'ok' : d.checked ? (seq[k] === k ? 'ok' : 'bad') : ''}" data-act="back" data-k="${k}">${m.steps[seq[k]]}</button></div>`).join('')}</div>
      <div class="pool">${pool.map(k => `<button data-act="add" data-k="${k}">${m.steps[k]}</button>`).join('')}</div>
      <div class="row"><button class="pri" data-act="check">Check order</button><button data-act="reset">Reset</button></div>
      <p class="fb ${d.done ? 'ok' : d.checked ? 'bad' : ''}">${d.done ? m.doneMsg || 'Correct order.' : d.checked ? `${seq.filter((x, k) => x === k).length}/${n} in the right spot. Tap the red ones to move them back.` : d.msg || ''}</p>`;
  } else {
    const ans = d.ans || {};
    body = m.items.map((it, k) => {
      const a = ans[k], right = answerOf(m, it);
      return `<div class="card" ${a === undefined ? 'data-noterm' : ''}><p class="q">${it.q}</p><div class="opts">${order(m, it, `${L.id}/${i}/${k}`).map(j => [optsOf(m, it)[j], j]).map(([o, j]) =>
        `<button class="${a === undefined ? '' : j === right ? 'ok' : j === a ? 'bad' : ''}" data-act="ans" data-k="${k}" data-j="${j}" ${a !== undefined ? 'disabled' : ''}>${o}</button>`).join('')}</div>
        <p class="fb ${a === undefined ? '' : a === right ? 'ok' : 'bad'}">${a === undefined ? '' : (a === right ? 'Correct. ' : 'Not quite. ') + it.why}</p></div>`;
    }).join('') + (Object.keys(ans).length ? '<button data-act="retry">Retry this mission</button>' : '');
  }
  el.innerHTML = `<div class="mhead"><h2>Mission ${i + 1}: ${m.title}</h2><span class="done">${done ? 'Done' + (s ? ` · ${s.right}/${s.total}` : '') : ''}</span></div>
    ${m.hint ? `<p class="hint">${m.hint}</p>` : ''}${body}
    ${done && m.explain ? `<div class="card explain"><h3>Explanation</h3>${m.explain}</div>` : ''}`;
  terms(el);
}

// ---------- hover definitions ----------
const GL = (window.GLOSSARY || []).slice().sort((a, b) => b.t.length - a.t.length);
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termRe = GL.length ? new RegExp(`\\b(${GL.map(g => esc(g.t)).join('|')})(?:s|es)?\\b`, 'gi') : null;
const findTerm = w => GL.find(g => g.cs ? g.t === w : g.t.toLowerCase() === w.toLowerCase());
// Underline the first use of each glossary term inside el, skipping buttons, code and unanswered questions.
function terms(el) {
  if (!termRe) return;
  const used = new Set(), nodes = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {acceptNode: n =>
    n.parentElement.closest('button,code,pre,.term,[data-noterm],h2') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const text = n.nodeValue; let last = 0, frag = null;
    for (const mt of text.matchAll(termRe)) {
      const g = findTerm(mt[1]); if (!g || used.has(g.t)) continue;
      used.add(g.t); frag ??= document.createDocumentFragment();
      frag.append(text.slice(last, mt.index));
      const sp = document.createElement('span');
      sp.className = 'term'; sp.tabIndex = 0; sp.dataset.def = g.d; sp.textContent = mt[0];
      frag.append(sp); last = mt.index + mt[0].length;
    }
    if (frag) { frag.append(text.slice(last)); n.replaceWith(frag); }
  }
}
const tip = document.createElement('div');
tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
document.body.append(tip);
function showTip(t) {
  tip.textContent = t.dataset.def; tip.hidden = false;
  const r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
  const y = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const hideTip = () => { tip.hidden = true; };
document.addEventListener('mouseover', e => { const t = e.target.closest('.term'); if (t) showTip(t); });
document.addEventListener('mouseout', e => { if (e.target.closest('.term')) hideTip(); });
document.addEventListener('focusin', e => { const t = e.target.closest('.term'); t ? showTip(t) : hideTip(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
addEventListener('scroll', hideTip, {passive: true});

function onLessonClick(L, e) {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) {
    const i = +b.closest('.panel').id.slice(1), m = L.missions[i], d = ms(L.id, i), k = +b.dataset.k;
    const act = b.dataset.act;
    if (act === 'tick') { const t = new Set(d.ticked || []); t.has(k) ? t.delete(k) : t.add(k); d.ticked = [...t]; }
    if (act === 'open') { d.cur = k; d.seen = [...new Set([...(d.seen || []), k])]; }
    if (act === 'ans') (d.ans ??= {})[k] = +b.dataset.j;
    if (act === 'retry') d.ans = {};
    if (act === 'add') { (d.seq ??= []).push(k); d.checked = false; d.msg = ''; }
    if (act === 'back' && !d.done) { d.seq.splice(k, 1); d.checked = false; }
    if (act === 'reset') { d.seq = []; d.done = false; d.checked = false; d.msg = ''; }
    if (act === 'check') {
      const seq = d.seq || [];
      if (seq.length < m.steps.length) d.msg = 'Place every step first.';
      else { d.done = seq.every((x, j) => x === j); d.checked = !d.done; }
    }
    save(); renderMission(L, i); progress(L);
    return;
  }
  if (e.target.id === 'resetL') { delete S.lessons[L.id]; save(); renderLesson(L); }
}

// ---------- shared tools ----------
const msg = t => { const m = $('tmsg'); if (m) m.textContent = t; };
document.addEventListener('click', e => {
  if (e.target.id === 'rename') { renderWelcome(); return; }
  if (e.target.id === 'resetAll') {
    if (!confirm('Erase progress in every lesson? Your name stays. Export first if you want a backup.')) return;
    S.lessons = {}; save(); route(); msg('All progress reset.'); return;
  }
  if (e.target.id !== 'exp') return;
  const t = new Date(), day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({...S, exported: t.toString()}, null, 2)], {type: 'application/json'}));
  a.download = `databricks-progress-${day}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  msg('Progress file saved to your downloads.');
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  try {
    const data = clean(JSON.parse(await e.target.files[0].text()));
    if (!data) throw 0;
    data.name ||= S.name; S = data; save(); route(); msg('Progress imported.');
  } catch (err) { msg('That file is not a progress export.'); }
});

// ---------- routing ----------
function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  app.onclick = null;
  if (!S.name) renderWelcome(); else if (byId[id]) renderLesson(byId[id]); else renderHub();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
}
