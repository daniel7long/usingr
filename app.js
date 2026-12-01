/* Langogo · R final project presentation. Vanilla JS, no build step. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function el(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  const C = { ink: '#16342B', green: '#2E9E6B', greenD: '#1F7A51', orange: '#F28C28', orangeD: '#C96A0E', red: '#D64545', grey: '#9AA7A1', line: '#E4DCCB', muted: '#5E716A' };
  const L = window.LEARNERS;
  const short = id => id.slice(3);
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  L.forEach(l => { l.d = +(l.t2 - l.t1).toFixed(2); });

  /* ---------- notes (speaker script + time budget, total ≈ 10:00) ---------- */
  const NOTES = [
    ['Title · 0:15', 'Hi everyone. I asked a simple question: if you practise speaking French in an app for two weeks, do you pause less when you talk? Press F for full screen.'],
    ['Question · 0:50', 'Langogo is my low-anxiety speaking app. The research question and the two hypotheses in plain words: H0 = no change, H1 = some change. Ask for a show of hands and click the tally buttons. Come back to the tally on the results slide.'],
    ['Design · 0:45', 'One group, tested before and after: T1, two weeks of practice, T2. Click each box. 8 learners × 2 time points × 2 tasks = 32 recordings. Each person is their own control.'],
    ['Data collection · 0:40', 'Who: 8 volunteers, A2 to B2. What: two unprepared monologues. Hover the bars: practice ranged from 5 to 183 minutes; only two people reached the 120-minute goal. Remember this for the discussion.'],
    ['Measuring a pause · 0:50', 'Use the slider: a pause is any silence of at least 0.25 s. Slide it to show how the count changes with the rule. A script did this automatically, so I could not bias it as the app developer. Outcome: pauses per minute.'],
    ['Why a paired t-test · 0:50', 'Same people twice, so the scores are not independent. Toggle raw scores (huge overlap) vs each person’s change. The t-test asks: is the average change different from 0? Assumption: differences roughly normal, checked with Shapiro-Wilk.'],
    ['R workflow · 1:00', 'Walk through the five steps; click Run on 2 or 3 of them. Read, describe/plot, reshape to one row per learner, test, then robustness (Wilcoxon, Holm, correlation, power). All in a Quarto file with comments.'],
    ['Results · 0:55', 'Hover the lines. 28.6 to 29.6 pauses per minute. t(7) = 0.49, p = .64, CI from −3.9 to 5.9, dz = 0.17. Five learners paused more, three paused less. Compare with the show of hands.'],
    ['What the stats say · 0:55', 'Three guideline questions: why statistics, what they say, what it means. The interval crosses 0, so we fail to reject H0. Toggle “what we could have detected”: with n = 8 only about a 7 pauses/min change would show up. Inconclusive, not “no effect”.'],
    ['Extra checks · 0:35', 'Secondary measures: nothing after Holm correction. Practice vs change: rho = .57 but p = .14, and the direction is the opposite of what we hoped, so treat it as a hint at most.'],
    ['Conclusions · 0:50', 'Three takeaways. Click each limitation chip to show how a follow-up would fix it. Close with: bigger sample, control group, minimum practice, richer measures.'],
    ['Deniz’s question · 0:15', 'Read Deniz’s question out loud.'],
    ['My answer · 0:20', 'Read the answer. Link it back to the limitations.'],
    ['Gift Menu · 0:30', 'A quick look at the Gift Menu in the app: flowers earned by practising become gifts. The backend has been warming up since this page opened. Click the orange button if you want it full size.'],
    ['Thank you · 0:25', 'Thank Dr. Wiener and the whole class. Click “Send some flowers”.']
  ];

  /* ---------- stage scaling, navigation, chrome ---------- */
  const slides = $$('.slide');
  const stage = $('#stage');
  let cur = 0, timerStart = null, timerOn = false;

  function fit() {
    const fs = !!document.fullscreenElement;
    document.body.classList.toggle('fs', fs);
    const w = window.innerWidth, h = window.innerHeight - (fs ? 0 : 52);
    const s = Math.min(w / 1280, h / 720);
    stage.style.transform = 'scale(' + s + ') translateY(' + (fs ? 0 : -26 / s) + 'px)';
  }
  window.addEventListener('resize', fit); document.addEventListener('fullscreenchange', fit); fit();

  const dots = $('#dots');
  slides.forEach((s, i) => { const d = document.createElement('i'); d.title = (i + 1) + '. ' + s.dataset.title; d.onclick = () => go(i); dots.appendChild(d); });

  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => { s.classList.toggle('active', k === i); s.classList.toggle('past', k < i); });
    $$('#dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    $('#progress i').style.width = ((i + 1) / slides.length * 100) + '%';
    const n = NOTES[i]; if (n) { $('#notes h4').textContent = n[0]; $('#notes p').textContent = n[1]; }
    if (i > 0 && timerStart == null) startTimer();
    cur = i;
    try { history.replaceState(null, '', '#' + (i + 1)); } catch (e) {}
    onEnter(i);
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);
  $('#next').onclick = next; $('#prev').onclick = prev;
  $$('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));

  function toggleFS() {
    if (!document.fullscreenElement) (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement).catch(() => {});
    else document.exitFullscreen();
  }
  $('#btn-fs').onclick = toggleFS;
  $('#btn-notes').onclick = () => { $('#notes').hidden = !$('#notes').hidden; };
  $('#btn-timer').onclick = toggleTimer;

  function startTimer() { timerStart = Date.now(); }
  function toggleTimer() {
    const t = $('#timer'); t.hidden = !t.hidden; timerOn = !t.hidden;
    if (timerOn && timerStart == null) startTimer();
  }
  setInterval(() => {
    if (!timerOn || timerStart == null) return;
    const rem = 600 - Math.floor((Date.now() - timerStart) / 1000), a = Math.abs(rem);
    const t = $('#timer'); t.textContent = (rem < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0');
    t.classList.toggle('warn', rem <= 60 && rem > 0); t.classList.toggle('over', rem <= 0);
  }, 250);

  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase(), isRange = tag === 'input' && e.target.type === 'range';
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': if (isRange && e.key === 'ArrowRight') return; e.preventDefault(); next(); break;
      case ' ': case 'Enter': if (tag === 'a') return; if (e.key === 'Enter' && tag === 'button') return; e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': if (isRange && e.key === 'ArrowLeft') return; e.preventDefault(); prev(); break;
      case 'Home': go(0); break; case 'End': go(slides.length - 1); break;
      case 'f': case 'F': toggleFS(); break;
      case 'n': case 'N': $('#btn-notes').click(); break;
      case 't': case 'T': toggleTimer(); break;
      case 'r': case 'R': timerStart = Date.now(); break;
      case 'Escape': break;
    }
  });
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.blur(); });
  let tx = null;
  document.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 70) (dx < 0 ? next : prev)(); tx = null; }, { passive: true });
  let idle; function wake() { document.body.classList.remove('idle'); clearTimeout(idle); if (document.fullscreenElement) idle = setTimeout(() => document.body.classList.add('idle'), 2500); }
  document.addEventListener('mousemove', wake);

  /* ---------- warm-up of the Langogo backend (Render free instance sleeps when idle) ---------- */
  const BACKEND = 'https://langogo.onrender.com/health';
  let warmReady = false;
  function setWarm(state) {
    const pill = $('#warm-pill'), card = $('#warm-card');
    const ok = state === 'ready';
    pill.classList.toggle('ok', ok); $('span', pill).textContent = ok ? 'Langogo server: awake ✓' : (state === 'unsure' ? 'Langogo server: still trying…' : 'Langogo server: waking up…');
    $('.dot', pill).classList.toggle('ok', ok);
    card.classList.toggle('ok', ok); $('#warm-text').textContent = ok ? 'Langogo server is awake: the Gift Menu will open instantly.' : 'Warming up the Langogo server…';
  }
  async function pingOnce() {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 80000);
    try { const r = await fetch(BACKEND, { cache: 'no-store', signal: ctl.signal }); clearTimeout(to); return r.ok; }
    catch (e) {
      clearTimeout(to);
      if (e.name === 'AbortError') return false;
      try { await fetch(BACKEND, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(80000) : undefined }); return true; } catch (_) { return false; }
    }
  }
  async function warmLoop() {
    setWarm('warming');
    for (let i = 0; i < 60 && !warmReady; i++) { warmReady = await pingOnce(); if (!warmReady) { if (i > 5) setWarm('unsure'); await sleep(3000); } }
    setWarm(warmReady ? 'ready' : 'unsure');
    try { fetch('https://langogo-v3.vercel.app/gifts', { mode: 'no-cors', cache: 'no-store' }).catch(() => {}); } catch (e) {}
  }
  setInterval(() => { if (document.visibilityState === 'visible') pingOnce().then(ok => { if (ok) { warmReady = true; setWarm('ready'); } else { warmReady = false; warmLoop(); } }); }, 4 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !warmReady) warmLoop(); });
  warmLoop();

  /* ---------- per-slide entry hooks ---------- */
  let giftLoaded = false;
  function loadGift() { if (giftLoaded) return; const f = $('#gift-frame'); f.removeAttribute('loading'); f.src = f.dataset.src; giftLoaded = true; }
  function onEnter(i) {
    if (i >= 11) loadGift(); // start loading the Gift Menu a few slides early so it is ready
    if (slides[i].dataset.title === 'Analysis in R') runR();
    if (slides[i].dataset.title === 'Results') drawSlope();
    if (slides[i].dataset.title === 'What the statistics say') drawCI(ciMode);
  }

  /* ---------- slide 2: show-of-hands tally ---------- */
  const votes = (() => { try { return JSON.parse(localStorage.getItem('votes')) || { less: 0, same: 0, more: 0 }; } catch (e) { return { less: 0, same: 0, more: 0 }; } })();
  function paintVotes() { $$('#poll [data-vote]').forEach(b => { const k = b.dataset.vote; if (votes[k] != null && $('b', b)) $('b', b).textContent = votes[k]; }); try { localStorage.setItem('votes', JSON.stringify(votes)); } catch (e) {} }
  $$('#poll [data-vote]').forEach(b => b.onclick = () => { const k = b.dataset.vote; if (k === 'reset') { votes.less = votes.same = votes.more = 0; } else votes[k]++; paintVotes(); });
  paintVotes();

  /* ---------- slide 3: design timeline ---------- */
  const TL = {
    t1: ['T1 · Pre-test (Week 0)', ['Two <b>unprepared</b> monologues, up to 2 minutes each: a six-picture story and a short opinion task.', 'Recorded on the learner’s own phone, no planning time.', 'This gives each person’s <b>baseline</b> pauses per minute.']],
    prac: ['Two weeks of Langogo practice', ['Short French dialogues: record one role, get automatic feedback on pronunciation and fluency, retry any line.', 'Goal: at least 4 sessions a week, about 15 minutes each (≈ 120 minutes).', 'The app logged every learner’s total minutes. Actual use: <b>5 to 183</b> minutes.']],
    t2: ['T2 · Post-test (Week 3)', ['Same two tasks with <b>parallel versions</b>, same phone-recording routine.', 'Same automatic script measures the pauses.', 'Key quantity per learner: <b>difference = T2 − T1</b>. That is what the paired test analyses.']]
  };
  function showNode(k) {
    $$('#timeline .node').forEach(n => n.classList.toggle('active', n.dataset.node === k));
    const [t, li] = TL[k]; $('#timeline-detail').innerHTML = '<h3>' + t + '</h3><ul>' + li.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  }
  $$('#timeline .node').forEach(n => n.onclick = () => showNode(n.dataset.node));
  $('#timeline .bar').onclick = () => showNode('prac'); $('#timeline .bar').style.cursor = 'pointer';
  showNode('t1');

  /* ---------- slide 4: participants + dose bars ---------- */
  (function () {
    const counts = { A2: 2, B1: 3, B2: 3 }, box = $('#cefr');
    Object.keys(counts).forEach(k => { const d = document.createElement('div'); d.style.height = (counts[k] / 3 * 100) + '%'; d.innerHTML = '<span>n =</span><b>' + counts[k] + '</b><span>CEFR ' + k + '</span>'; box.appendChild(d); });
    const W = 380, H = 210, m = { l: 8, r: 8, t: 14, b: 30 }, svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, $('#dose-bars'));
    const sorted = [...L].sort((a, b) => a.min - b.min), max = 200, bw = (W - m.l - m.r) / 8;
    const y = v => H - m.b - (v / max) * (H - m.t - m.b);
    el('line', { x1: m.l, x2: W - m.r, y1: y(120), y2: y(120), stroke: C.orange, 'stroke-dasharray': '5 4', 'stroke-width': 2 }, svg);
    el('text', { x: m.l, y: y(120) - 5, 'font-size': 12, fill: C.orangeD, 'font-weight': 700 }, svg, 'goal: 120 min');
    sorted.forEach((l, i) => {
      const x = m.l + i * bw + 5, g = el('g', { style: 'cursor:pointer' }, svg);
      const r = el('rect', { x, y: y(l.min), width: bw - 10, height: H - m.b - y(l.min), rx: 5, fill: l.min >= 120 ? C.green : '#A9D9C0' }, g);
      el('text', { x: x + (bw - 10) / 2, y: y(l.min) - 4, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: C.ink }, g, Math.round(l.min));
      el('text', { x: x + (bw - 10) / 2, y: H - 12, 'text-anchor': 'middle', 'font-size': 11, fill: C.muted }, g, short(l.id));
      g.onmouseenter = () => { r.setAttribute('fill', C.orange); $('#dose-note').textContent = l.id + ': ' + l.min + ' min · CEFR ' + l.cefr + ' · ' + l.yrs + ' yr of French'; };
      g.onmouseleave = () => { r.setAttribute('fill', l.min >= 120 ? C.green : '#A9D9C0'); };
    });
  })();

  /* ---------- slide 5: waveform + pause threshold ---------- */
  (function () {
    const seq = [1.2, .18, .9, .42, 1.5, .12, .7, .65, 1.1, .27, 1.3, .15, .8, .9, 1.6, .22, 1.0, .35, .9, .1, 1.4, .55, 1.2, .2, 1.0, .3, 1.1, .16, .95, .7];
    const step = .05, bars = [], span = seq.reduce((a, b) => a + b, 0);
    let t = 0, k = 0;
    seq.forEach((d, i) => { const speech = i % 2 === 0; const n = Math.round(d / step); for (let j = 0; j < n; j++) { const r = Math.abs(Math.sin((k++) * 12.9898) * 43758.5453) % 1; bars.push({ speech, i, a: speech ? .28 + .72 * (.35 + .65 * Math.abs(Math.sin(j * .55 + i))) * (.6 + .4 * r) : .05 + .04 * r }); } });
    const sils = seq.map((d, i) => ({ d, i })).filter(o => o.i % 2 === 1);
    const svg = $('#wave'), W = 1160, H = 190, bw = W / bars.length;
    const bandEls = []; { let pos = 0; seq.forEach((d, i) => { if (i % 2 === 1) bandEls.push({ i, d, r: el('rect', { x: pos / span * W, width: d / span * W, y: 6, height: H - 12, rx: 6, fill: 'rgba(242,140,40,.16)' }, svg) }); pos += d; }); }
    const rects = bars.map((b, idx) => { const h = b.a * 150; return el('rect', { x: idx * bw, width: Math.max(bw - .6, .6), y: H / 2 - h / 2, height: h, rx: 1 }, svg); });
    const labels = [];
    function paint() {
      const thr = +$('#thr').value; let n = 0;
      $('#thr-val').textContent = thr.toFixed(2);
      rects.forEach((r, idx) => { const b = bars[idx]; const isPause = !b.speech && seq[b.i] >= thr - 1e-9; r.setAttribute('fill', b.speech ? C.green : (isPause ? C.orange : '#C9D3CE')); r.setAttribute('opacity', b.speech ? 1 : (isPause ? .95 : .9)); });
      sils.forEach(o => { if (o.d >= thr - 1e-9) n++; }); bandEls.forEach(b => b.r.setAttribute('opacity', b.d >= thr - 1e-9 ? 1 : 0));
      $('#wave-n').textContent = n; $('#wave-rate').textContent = (n / span * 60).toFixed(0);
    }
    $('#thr').oninput = paint; paint();
    const text = [
      'Step 1 · Each recording is converted to 16 kHz mono audio so every recording is measured the same way.',
      'Step 2 · The signal is cut into 10-millisecond frames, and the loudness of each frame is computed.',
      'Step 3 · An adaptive loudness threshold labels every frame <b>speech</b> (green) or <b>silence</b> (grey).',
      'Step 4 · A silence of <b>0.25 s or longer</b> counts as a pause (orange). Pauses per minute = pauses ÷ speaking time × 60.'
    ];
    function setStep(s) { $$('#pipe .step').forEach((b, i) => b.classList.toggle('on', i <= s && i === s)); $('#pipe-text').innerHTML = text[s]; }
    $$('#pipe .step').forEach((b, i) => b.onclick = () => setStep(i)); setStep(3);
  })();

  /* ---------- slide 6: why paired ---------- */
  (function () {
    const svg = $('#pair-svg'), W = 640, H = 440, m = { l: 56, r: 24, t: 24, b: 44 };
    function render(mode) {
      svg.innerHTML = '';
      if (mode === 'raw') {
        const y = v => H - m.b - (v - 15) / 25 * (H - m.t - m.b), xs = [190, 470];
        [20, 25, 30, 35].forEach(v => { el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: '#EFE8D8' }, svg); el('text', { x: m.l - 8, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 14, fill: C.muted }, svg, v); });
        ['T1 · before', 'T2 · after'].forEach((t, i) => el('text', { x: xs[i], y: H - 14, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: C.ink }, svg, t));
        el('text', { x: 16, y: 14, 'font-size': 14, fill: C.muted }, svg, 'pauses per minute');
        [['t1', 0], ['t2', 1]].forEach(([k, i]) => {
          const vals = L.map(l => l[k]), mu = mean(vals), sd = Math.sqrt(vals.reduce((a, v) => a + (v - mu) ** 2, 0) / 7);
          el('rect', { x: xs[i] - 60, y: y(mu + sd), width: 120, height: y(mu - sd) - y(mu + sd), fill: 'rgba(242,140,40,.15)', rx: 8 }, svg);
          L.forEach((l, j) => el('circle', { cx: xs[i] + (j - 3.5) * 11, cy: y(l[k]), r: 6, fill: C.grey, opacity: .9 }, svg));
          el('line', { x1: xs[i] - 70, x2: xs[i] + 70, y1: y(mu), y2: y(mu), stroke: C.red, 'stroke-width': 3 }, svg);
          el('text', { x: xs[i] + 78, y: y(mu) + 5, 'font-size': 15, 'font-weight': 700, fill: C.red }, svg, mu.toFixed(1));
        });
        $('#pair-text').innerHTML = '<h3>Ignoring the pairing</h3><p>People differ a lot: some speak slowly, some quickly, <b>20 to 35 pauses a minute</b>. The two clouds overlap almost completely.</p><p class="muted">A change of +1 would be lost in this person-to-person noise.</p>';
      } else {
        const y = v => (H - m.b) - (v + 10) / 20 * (H - m.t - m.b), x0 = m.l + 10, bw = (W - m.l - m.r - 20) / 8;
        [-10, -5, 0, 5, 10].forEach(v => { el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? C.ink : '#EFE8D8', 'stroke-width': v === 0 ? 2 : 1 }, svg); el('text', { x: m.l - 8, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 14, fill: C.muted }, svg, (v > 0 ? '+' : '') + v); });
        el('text', { x: 16, y: 14, 'font-size': 14, fill: C.muted }, svg, 'change in pauses/min (T2 − T1)');
        [...L].sort((a, b) => a.d - b.d).forEach((l, i) => {
          const h = Math.abs(y(l.d) - y(0));
          el('rect', { x: x0 + i * bw + 5, y: l.d >= 0 ? y(l.d) : y(0), width: bw - 10, height: h, rx: 5, fill: l.d >= 0 ? C.orange : C.green }, svg);
          el('text', { x: x0 + i * bw + bw / 2, y: H - 18, 'text-anchor': 'middle', 'font-size': 12, fill: C.muted }, svg, short(l.id));
          el('text', { x: x0 + i * bw + bw / 2, y: (l.d >= 0 ? y(l.d) - 5 : y(l.d) + 16), 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: C.ink }, svg, (l.d > 0 ? '+' : '') + l.d.toFixed(1));
        });
        const mu = mean(L.map(l => l.d)); el('line', { x1: m.l, x2: W - m.r, y1: y(mu), y2: y(mu), stroke: C.red, 'stroke-width': 3, 'stroke-dasharray': '7 5' }, svg);
        el('text', { x: W - m.r - 4, y: y(mu) - 7, 'text-anchor': 'end', 'font-size': 15, 'font-weight': 800, fill: C.red }, svg, 'mean = +1.0');
        $('#pair-text').innerHTML = '<h3>Using the pairing</h3><p>Subtract each person’s own T1 from their T2. Now there is <b>one number per learner</b> and stable differences cancel out.</p><p>The <b>paired t-test</b> asks: is the average of these 8 changes different from 0?</p><p class="muted small">Assumption: changes are roughly normal, checked with Shapiro–Wilk (p = .38) and backed up by a Wilcoxon test.</p>';
      }
    }
    $$('#pair-seg button').forEach(b => b.onclick = () => { $$('#pair-seg button').forEach(x => x.classList.toggle('on', x === b)); render(b.dataset.m); });
    render('raw');
  })();

  /* ---------- slide 7: R walkthrough ---------- */
  const RS = [
    { t: 'Read the data', why: 'read_csv() loads the file; the factor makes T1 come before T2 in tables and plots.',
      code: 'library(tidyverse)          # dplyr, tidyr, ggplot2 ...\nd <- read_csv("langogo_pauses.csv")\nd$time <- factor(d$time, levels = c("T1", "T2"))\nglimpse(d)                  # quick check of the data',
      out: 'Rows: «16»\nColumns: 12\n$ participant    <chr> "FR-3FW6", "FR-3FW6", "FR-6KV7", ...\n$ time           <fct> T1, T2, T1, T2, T1, T2, ...\n$ phonation_ratio <dbl> 0.6361, 0.6000, 0.4414, 0.4394, ...\n$ pauses_per_min <dbl> 31.5224, 32.6686, 24.9852, 26.5762, ...\n\nn_distinct(d$participant)  →  «8»     sum(is.na(d))  →  «0»' },
    { t: 'Describe and plot', why: 'group_by() + summarise() give the mean and SD at each time point; ggplot draws one grey line per learner.',
      code: 'desc <- d |>\n  group_by(time) |>\n  summarise(n = n(),\n            pauses_mean = mean(pauses_per_min),\n            pauses_sd   = sd(pauses_per_min))\n\nggplot(d, aes(time, pauses_per_min, group = participant)) +\n  geom_line(colour = "grey60") + geom_point() +\n  stat_summary(aes(group = 1), fun = mean, geom = "line", colour = "red")',
      out: '# A tibble: 2 × 4\n  time      n pauses_mean pauses_sd\n  <fct> <int>       <dbl>     <dbl>\n1 T1        8        «28.6»      5.20\n2 T2        8        «29.6»      3.57' },
    { t: 'One row per learner', why: 'pivot_wider() puts T1 and T2 side by side, so a learner’s change is simply T2 minus T1.',
      code: 'w <- d |>\n  select(participant, time, pauses_per_min) |>\n  pivot_wider(names_from = time,\n              values_from = pauses_per_min)\n\n# difference score: positive = MORE pauses after practice\nw$diff_pauses <- w$T2 - w$T1',
      out: '  participant   T1    T2  diff_pauses\n  FR-3FW6     31.5  32.7        1.15\n  FR-6KV7     25.0  26.6        1.59\n  FR-7DCZ     35.3  32.0       -3.29\n  FR-CCE9     28.0  24.5       -3.51\n  FR-JNRF     32.9  25.6       -7.30\n  FR-U3QB     24.1  33.2        9.11\n  FR-UANK     31.6  32.8        1.12\n  FR-XZ2G     20.0  29.3        9.26' },
    { t: 'Check, then test', why: 'Shapiro–Wilk checks the normality assumption; t.test(paired = TRUE) is the main test; dz is the effect size.',
      code: 'shapiro.test(w$diff_pauses)        # H0: differences are normal\n\ntt <- t.test(w$T2, w$T1, paired = TRUE)\ntt\n\ndz <- mean(w$diff_pauses) / sd(w$diff_pauses)   # Cohen\'s dz\ndz',
      out: 'Shapiro-Wilk:  W = 0.913,  p-value = «0.379»   (no evidence against normality)\n\nPaired t-test\nt = «0.488», df = 7, p-value = «0.640»\n95 percent confidence interval: «-3.90  5.93»\nmean difference: 1.01\n\ndz = 0.173' },
    { t: 'Robustness and extras', why: 'Wilcoxon needs no normality; Holm corrects the three extra tests; Spearman looks at practice time; power.t.test shows what n = 8 can detect.',
      code: 'wilcox.test(w$T2, w$T1, paired = TRUE)\n\nsec$p_holm <- p.adjust(sec$p, method = "holm")\n\ncor.test(w$practice_min, w$diff_pauses, method = "spearman")\n\npower.t.test(n = 8, power = 0.80, sd = 1,\n             sig.level = 0.05, type = "paired")',
      out: 'Wilcoxon signed-rank:  V = 21, p-value = «0.742»\nHolm-adjusted p (3 secondary measures):  1, 1, 1\nSpearman:  rho = 0.571, p-value = «0.139»\nPower: n = 8, power = 0.8  →  delta ≈ «1.16»  (SDs)' }
  ];
  const hiCode = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/(#.*$)|("[^"]*")|(\b[A-Za-z_.][\w.]*)(?=\()/gm, (m, c, s2, f) => c ? '<span class="c">' + c + '</span>' : s2 ? '<span class="s">' + s2 + '</span>' : '<span class="f">' + f + '</span>');
  const hiOut = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/«([^»]*)»/g, '<span class="hi">$1</span>');
  let rCur = 0, rToken = 0;
  const rs = $('#rsteps');
  RS.forEach((s, i) => { const b = document.createElement('button'); b.className = 'rstep'; b.innerHTML = '<b>' + (i + 1) + '</b>' + s.t; b.onclick = () => { rCur = i; showR(true); }; rs.appendChild(b); });
  async function showR(run) {
    $$('.rstep').forEach((b, i) => b.classList.toggle('on', i === rCur));
    $('#r-why').textContent = RS[rCur].why; $('#r-code').innerHTML = hiCode(RS[rCur].code);
    const tok = ++rToken, lines = RS[rCur].out.split('\n'), o = $('#r-out');
    if (!run) { o.innerHTML = hiOut(RS[rCur].out); return; }
    o.innerHTML = '';
    for (let i = 0; i < lines.length; i++) { if (tok !== rToken) return; o.innerHTML = hiOut(lines.slice(0, i + 1).join('\n')); await sleep(110); }
  }
  $('#r-run').onclick = () => showR(true);
  function runR() { showR(true); }
  showR(false);

  /* ---------- slide 8: slope chart ---------- */
  let slopeDone = false, showAll = false;
  function drawSlope() {
    const svg = $('#slope'); svg.innerHTML = '';
    const W = 560, H = 420, m = { t: 30, b: 44 }, xs = [150, 420], y = v => H - m.b - (v - 15) / 25 * (H - m.t - m.b);
    [20, 25, 30, 35, 40].forEach(v => { el('line', { x1: 60, x2: 520, y1: y(v), y2: y(v), stroke: '#EFE8D8' }, svg); el('text', { x: 50, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 14, fill: C.muted }, svg, v); });
    el('text', { x: 12, y: 16, 'font-size': 14, fill: C.muted }, svg, 'silent pauses per minute');
    ['T1 · before', 'T2 · after'].forEach((t, i) => el('text', { x: xs[i], y: H - 14, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: C.ink }, svg, t));
    const tip = el('g', { opacity: 0 }, svg), tipBg = el('rect', { rx: 8, fill: C.ink, height: 28, width: 230 }, tip), tipT = el('text', { 'font-size': 14, fill: '#fff', x: 10, y: 19 }, tip);
    L.forEach(l => {
      const g = el('g', { style: 'cursor:pointer' }, svg);
      const ln = el('line', { x1: xs[0], y1: y(l.t1), x2: xs[1], y2: y(l.t2), stroke: C.grey, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .75 }, g);
      el('line', { x1: xs[0], y1: y(l.t1), x2: xs[1], y2: y(l.t2), stroke: 'transparent', 'stroke-width': 18 }, g);
      const c1 = el('circle', { cx: xs[0], cy: y(l.t1), r: 6, fill: '#6F7D77' }, g), c2 = el('circle', { cx: xs[1], cy: y(l.t2), r: 6, fill: '#6F7D77' }, g);
      if (showAll) { el('text', { x: xs[0] - 12, y: y(l.t1) + 4, 'text-anchor': 'end', 'font-size': 11, fill: C.muted }, svg, short(l.id)); }
      const on = () => { ln.setAttribute('stroke', l.d >= 0 ? C.orange : C.green); ln.setAttribute('stroke-width', 5); ln.setAttribute('opacity', 1); $('#slope-note').innerHTML = '<b>' + l.id + '</b>: ' + l.t1.toFixed(1) + ' → ' + l.t2.toFixed(1) + ' (' + (l.d > 0 ? '+' : '') + l.d.toFixed(1) + ' pauses/min)'; };
      const off = () => { ln.setAttribute('stroke', C.grey); ln.setAttribute('stroke-width', 3); ln.setAttribute('opacity', .75); };
      g.onmouseenter = on; g.onmouseleave = off; g.onclick = on;
    });
    if ($('#tgl-mean').classList.contains('on')) {
      const m1 = mean(L.map(l => l.t1)), m2 = mean(L.map(l => l.t2));
      el('line', { x1: xs[0], y1: y(m1), x2: xs[1], y2: y(m2), stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' }, svg);
      el('circle', { cx: xs[0], cy: y(m1), r: 9, fill: C.red }, svg); el('circle', { cx: xs[1], cy: y(m2), r: 9, fill: C.red }, svg);
      el('text', { x: xs[0] - 16, y: y(m1) + 5, 'text-anchor': 'end', 'font-size': 16, 'font-weight': 800, fill: C.red }, svg, m1.toFixed(1));
      el('text', { x: xs[1] + 16, y: y(m2) + 5, 'font-size': 16, 'font-weight': 800, fill: C.red }, svg, m2.toFixed(1));
    }
  }
  $('#tgl-mean').onclick = e => { e.currentTarget.classList.toggle('on'); e.currentTarget.textContent = e.currentTarget.classList.contains('on') ? 'Group mean ✓' : 'Group mean'; drawSlope(); };
  $('#tgl-all').onclick = e => { showAll = !showAll; e.currentTarget.classList.toggle('on', showAll); drawSlope(); };
  drawSlope();

  /* ---------- slide 9: confidence interval ---------- */
  let ciMode = 'ci';
  function drawCI(mode) {
    ciMode = mode; const svg = $('#ci'); svg.innerHTML = '';
    const W = 1160, x = v => 80 + (v + 10) / 20 * 1000, cy = 92;
    for (let v = -10; v <= 10; v += 5) { el('line', { x1: x(v), x2: x(v), y1: cy + 30, y2: cy + 38, stroke: C.muted }, svg); el('text', { x: x(v), y: cy + 58, 'text-anchor': 'middle', 'font-size': 15, fill: C.muted }, svg, (v > 0 ? '+' : '') + v); }
    el('line', { x1: x(-10), x2: x(10), y1: cy + 30, y2: cy + 30, stroke: C.muted }, svg);
    el('text', { x: x(-10), y: 22, 'font-size': 15, fill: C.green, 'font-weight': 700 }, svg, '← fewer pauses after practice');
    el('text', { x: x(10), y: 22, 'text-anchor': 'end', 'font-size': 15, fill: C.orangeD, 'font-weight': 700 }, svg, 'more pauses after practice →');
    el('line', { x1: x(0), x2: x(0), y1: 34, y2: cy + 30, stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, svg);
    el('text', { x: x(0) + 8, y: 52, 'font-size': 15, 'font-weight': 700, fill: C.ink }, svg, '0 = no change (H₀)');
    if (mode === 'power') {
      const d = 6.8; [-d, d].forEach(v => { el('line', { x1: x(v), x2: x(v), y1: 60, y2: cy + 30, stroke: C.orange, 'stroke-width': 3 }, svg); });
      el('rect', { x: x(-d), y: 62, width: x(d) - x(-d), height: cy + 28 - 62, fill: 'rgba(242,140,40,.10)' }, svg);
      el('text', { x: x(d) + 8, y: 76, 'font-size': 15, 'font-weight': 700, fill: C.orangeD }, svg, '≈ ±6.8: smallest change');
      el('text', { x: x(d) + 8, y: 94, 'font-size': 15, 'font-weight': 700, fill: C.orangeD }, svg, 'this study could reliably detect');
    }
    el('rect', { x: x(-3.9), y: cy - 9, width: x(5.93) - x(-3.9), height: 18, rx: 9, fill: C.green, opacity: .85 }, svg);
    el('circle', { cx: x(1.01), cy, r: 11, fill: C.red, stroke: '#fff', 'stroke-width': 3 }, svg);
    el('text', { x: x(1.01), y: cy - 20, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: C.red }, svg, '+1.0');
    el('text', { x: x(-3.9), y: cy + 5, 'text-anchor': 'end', dx: -8, 'font-size': 14, fill: C.ink }, svg, '−3.9');
    el('text', { x: x(5.93), y: cy + 5, dx: 8, 'font-size': 14, fill: C.ink }, svg, '+5.9');
    $$('#ci-seg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  }
  $$('#ci-seg button').forEach(b => b.onclick = () => drawCI(b.dataset.m));
  drawCI('ci');

  /* ---------- slide 10: dose scatter ---------- */
  (function () {
    const svg = $('#dose-svg'), W = 520, H = 330, m = { l: 52, r: 18, t: 16, b: 44 };
    const x = v => m.l + v / 200 * (W - m.l - m.r), y = v => H - m.b - (v + 10) / 22 * (H - m.t - m.b);
    [-10, -5, 0, 5, 10].forEach(v => { el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? C.ink : '#EFE8D8', 'stroke-dasharray': v === 0 ? '5 4' : '' }, svg); el('text', { x: m.l - 8, y: y(v) + 5, 'text-anchor': 'end', 'font-size': 13, fill: C.muted }, svg, (v > 0 ? '+' : '') + v); });
    [0, 50, 100, 150, 200].forEach(v => el('text', { x: x(v), y: H - 24, 'text-anchor': 'middle', 'font-size': 13, fill: C.muted }, svg, v));
    el('text', { x: (m.l + W - m.r) / 2, y: H - 4, 'text-anchor': 'middle', 'font-size': 14, fill: C.ink }, svg, 'total Langogo practice (minutes)');
    el('text', { x: 4, y: 12, 'font-size': 13, fill: C.muted }, svg, 'change in pauses/min');
    const xm = mean(L.map(l => l.min)), ym = mean(L.map(l => l.d)), b = L.reduce((a, l) => a + (l.min - xm) * (l.d - ym), 0) / L.reduce((a, l) => a + (l.min - xm) ** 2, 0), a0 = ym - b * xm;
    el('line', { x1: x(0), y1: y(a0), x2: x(200), y2: y(a0 + b * 200), stroke: C.red, 'stroke-width': 2.5, opacity: .8 }, svg);
    L.forEach(l => { const c = el('circle', { cx: x(l.min), cy: y(l.d), r: 8, fill: C.green, stroke: '#fff', 'stroke-width': 2, style: 'cursor:pointer' }, svg);
      const on = () => { c.setAttribute('fill', C.orange); $('#dose-hint').innerHTML = '<b>' + l.id + '</b>: ' + l.min + ' min of practice → ' + (l.d > 0 ? '+' : '') + l.d.toFixed(1) + ' pauses/min'; };
      c.onmouseenter = on; c.onclick = on; c.onmouseleave = () => c.setAttribute('fill', C.green); });
  })();

  /* ---------- slide 11: limitations ---------- */
  (function () {
    const LM = [
      ['No control group', 'Any change could be task familiarity or ordinary improvement. <b>Next:</b> add a comparison group that does not use the app.'],
      ['Tiny sample', 'n = 8 detects only large effects (dz ≥ 1.16). <b>Next:</b> a larger sample sized by a power analysis.'],
      ['Uneven practice', 'Only 2 of 8 reached the 120-minute goal. <b>Next:</b> require a minimum amount of practice.'],
      ['Coarse measure', 'Pauses inside vs between clauses are not separated; complexity and accuracy are unmeasured. <b>Next:</b> transcript-based measures.'],
      ['Tasks & devices', 'Fixed task order, phone recordings, shorter speaking span at T2. <b>Next:</b> counterbalance versions, standardise recording.'],
      ['Developer = researcher', 'I built Langogo. The automatic scoring limits bias. <b>Next:</b> independent analysis and a delayed post-test.']
    ], box = $('#limits');
    LM.forEach(([t, d], i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { $$('button', box).forEach(x => x.classList.toggle('on', x === b)); $('#limit-text').innerHTML = d; }; box.appendChild(b); });
  })();

  /* ---------- slides 12-13: image slots (Deniz's question and my answer) ---------- */
  $$('.shot').forEach(box => {
    const key = box.dataset.shot, exts = ['png', 'jpg', 'jpeg', 'webp', 'PNG', 'JPG'];
    function showImg(src) { box.innerHTML = ''; box.classList.add('has'); const im = new Image(); im.src = src; im.alt = box.dataset.label; box.appendChild(im); }
    function placeholder() {
      box.innerHTML = '<div class="drop"><b>' + box.dataset.label + '</b><br>Add the screenshot to the site as <code>img/' + key + '.png</code> (jpg or webp also work), then redeploy.<br><span class="small">Or drop an image here / choose a file to show it right now (this browser only).</span><br><label>Choose image<input type="file" accept="image/*"></label></div>';
      const inp = $('input', box); inp.onchange = () => inp.files[0] && showImg(URL.createObjectURL(inp.files[0]));
    }
    box.addEventListener('dragover', e => e.preventDefault());
    box.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) showImg(URL.createObjectURL(f)); });
    (async () => { for (const x of exts) { const ok = await new Promise(r => { const im = new Image(); im.onload = () => r(true); im.onerror = () => r(false); im.src = 'img/' + key + '.' + x; }); if (ok) return showImg('img/' + key + '.' + x); } placeholder(); })();
  });

  /* ---------- slide 15: flowers ---------- */
  $('#flowers').onclick = () => {
    const s = slides[slides.length - 1], f = ['🌸', '🌼', '🌺', '🌷'];
    for (let i = 0; i < 46; i++) { const e = document.createElement('div'); e.className = 'flower'; e.textContent = f[i % f.length]; e.style.left = (Math.random() * 1240) + 'px'; e.style.top = '0px'; e.style.animationDuration = (3 + Math.random() * 3) + 's'; e.style.animationDelay = (Math.random() * 1.2) + 's'; e.style.fontSize = (24 + Math.random() * 26) + 'px'; s.appendChild(e); setTimeout(() => e.remove(), 8000); }
  };

  /* ---------- start ---------- */
  const start = parseInt((location.hash || '').slice(1), 10);
  go(start >= 1 && start <= slides.length ? start - 1 : 0);
})();
