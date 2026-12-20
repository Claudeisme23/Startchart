/* Starchart languages. English is the source. Another language is a pack (lang/<code>.js, loaded by lang-boot.js)
   applied at load time:
   1) game data (names, rules text) is replaced by id,
   2) every text node the UI creates is translated as it appears (exact phrases, then patterns, then words),
   3) rich HTML sentences (coach, rules) go through L().
   Then FIT shrinks any text that would overflow its box, so boxes keep their size and nothing is cut. */
(function (root) {
  const KEY = 'starchart.lang';
  const LIST = root.SC_LANG_LIST || [['en', 'English']];
  const want = root.SC_LANG_CODE || 'en';
  const P = want !== 'en' && root.SC_LANG_PACKS && root.SC_LANG_PACKS[want] || null;
  const code = P ? want : 'en';
  const M = P ? P.meta : { code: 'en', name: 'English', rank: { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }, num: { thou: ',', dec: '.', units: ['M', 'B', 'T'] }, langTitle: 'Language', langNote: 'You can change it later in Settings' };
  try { document.documentElement.lang = code; } catch (e) {}
  root.LANG = { code, on: !!P, fr: code === 'fr', meta: M, list: LIST,
    set(c) { if (!LIST.some(l => l[0] === c)) return; try { localStorage.setItem(KEY, c); sessionStorage.setItem('sc.skipIntro', '1'); } catch (e) {} location.reload(); } };

  // ---------------- data ----------------
  function applyData(D) {
    if (!P || !D) return;
    const F = P.DATA, two = (map, k, o, a, b) => { const t = map && map[k]; if (t) { if (t[0]) o[a] = t[0]; if (t[1]) o[b] = t[1]; } };
    D.SUITS.forEach(s => { if (F.SUITS[s.id]) s.name = F.SUITS[s.id]; });
    D.CONSTELLATIONS.forEach(o => two(F.CONSTELLATIONS, o.id, o, 'name', 'desc'));
    for (const g of ['ENHANCEMENTS', 'EDITIONS', 'SEALS', 'PACKS']) for (const k of Object.keys(D[g] || {})) two(F[g], k, D[g][k], 'name', 'text');
    for (const g of ['COMETS', 'CHARTS', 'ECLIPSES', 'INSTRUMENTS', 'TAGS', 'CHALLENGES', 'ACHIEVEMENTS']) (D[g] || []).forEach(o => two(F[g], o.id, o, 'name', 'text'));
    D.CHARTS.forEach(o => { if (o.kind === 'map') { const c = D.CONSTELLATIONS.find(x => x.id === o.con); o.name = M.mapName.replace('{c}', c.name); o.text = M.mapText.replace('{c}', c.name); } });
    D.DECKS.forEach(o => { const t = F.DECKS[o.id]; if (!t) return; o.name = t[0]; o.text = t[1]; if (o.unlock && t[2]) o.unlock = Object.assign({}, o.unlock, { text: t[2] }); });
    (D.HEROES || []).forEach(o => { const t = F.HEROES[o.id]; if (!t) return; o.name = t[0]; o.role = t[1]; o.text = t[2]; if (o.unlock && t[3]) o.unlock = Object.assign({}, o.unlock, { text: t[3] }); });
    (D.STAKES || []).forEach((o, i) => { const t = F.STAKES[i]; if (t) { o.name = t[0]; o.text = t[1]; } });
    if (F.nightNames) D.CONFIG.nightNames = F.nightNames.slice();
    for (const r of [11, 12, 13, 14]) if (M.rank && M.rank[r]) D.RANK_LABEL[r] = M.rank[r];
  }
  applyData(root.SC_DATA);

  // ---------------- UI phrases ----------------
  const PH = P ? P.PH : {};
  const rx = (a, f) => (a || []).map(([s, t]) => { try { return [new RegExp(s, f), t]; } catch (e) { return null; } }).filter(Boolean);
  const PAT = rx(P && P.PAT), WORDS = rx(P && P.WORDS, 'g'), HTML_PAT = rx(P && P.HTML_PAT && P.HTML_PAT.map(([a, b]) => [a.replace(/\(\\w\+\)/g, '([^<]+?)'), b]));
  const HTML = P ? P.HTML : {};
  function tr(raw) {
    if (!P || !raw || !/[A-Za-z]/.test(raw)) return raw;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0], t = raw.trim();
    if (PH[t] !== undefined) return lead + PH[t] + trail;
    for (const [re, to] of PAT) if (re.test(raw)) return raw.replace(re, to);
    for (const [re, to] of PAT) if (re.test(t)) return lead + t.replace(re, to) + trail;
    let o = raw; for (const [re, to] of WORDS) o = o.replace(re, to);
    return o;
  }
  function L(html) {
    if (!P) return html;
    if (HTML[html]) return HTML[html];
    for (const [re, to] of HTML_PAT) if (re.test(html)) return html.replace(re, to);
    return html;
  }
  // Numbers: 1,234 · 1 234 · 1.234, and short units for huge scores.
  function fmt(n) {
    const N = M.num || {}, u = N.units || ['M', 'B', 'T'], dec = x => x.replace('.', N.dec || '.');
    if (n >= 999995e6) return dec((n / 1e12).toFixed(2)) + u[2]; if (n >= 999995e3) return dec((n / 1e9).toFixed(2)) + u[1];
    if (n >= 1e7) return dec((n / 1e6).toFixed(2)) + u[0];
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, N.thou === undefined ? ',' : N.thou);
  }

  // ---------------- live translation of the DOM ----------------
  const SKIP = new Set(['SCRIPT', 'STYLE', 'CANVAS', 'svg', 'SVG']);
  function walk(n) {
    if (n.nodeType === 3) { const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || SKIP.has(n.nodeName)) return;
    if (n.placeholder) { /* seeds keep their placeholder */ }
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  let fitT = 0;
  function queueFit() { clearTimeout(fitT); fitT = setTimeout(fitAll, 90); }
  // Elements that must stay one line and shrink to their width.
  const ONE_LINE = '.btn, .lbl, .stat .lbl, .blind-name, .con-name, .n-name, .prog-txt, .deck-count, .coach-who, .dk b, .hero b, .st-now b, h2, .sorts .lbl';
  // Boxes with a fixed size whose wrapped text must shrink to fit their height.
  const BOXED = '.t-txt b, .comet .nm, .chart .nm, .n-desc, .offer .desc, .pack-opt .desc, .hero small, .t-txt, .dk span, .night .skip, .eclipse-note, .st-now small, .hint, .tapnote, .tagline';
  const PARENT_BOXED = '.comet .nm, .chart .nm';
  function over(el) { return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1; }
  function overflows(el) {
    if (over(el)) return true;
    if (el.matches(PARENT_BOXED)) { const p = el.parentElement, r = el.getBoundingClientRect(), q = p.getBoundingClientRect(); return over(p) || r.bottom > q.bottom - 2 || r.width > q.width; }
    return false;
  }
  function fit(el) {
    if (!el.isConnected || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    if (el.dataset.fs) el.style.fontSize = ''; // reset to the stylesheet size, then shrink
    const base = parseFloat(getComputedStyle(el).fontSize); if (!base) return;
    el.dataset.fs = base;
    let s = base, k = 0;
    while (overflows(el) && k++ < 14 && s > base * 0.6) { s *= 0.93; el.style.fontSize = s.toFixed(2) + 'px'; }
  }
  function fitAll() {
    document.querySelectorAll(ONE_LINE).forEach(el => { if ((el.children.length === 0 || el.matches('.btn')) && !el.matches('.skip')) { if (!el.classList.contains('fit1')) el.classList.add('fit1'); fit(el); } });
    document.querySelectorAll(BOXED).forEach(fit);
  }
  root.FIT = { all: fitAll, queue: queueFit };
  function start() {
    if (P) walk(document.body);
    new MutationObserver(ms => {
      if (P) for (const m of ms) {
        if (m.type === 'characterData') { const v = m.target.nodeValue, t = tr(v); if (t !== v) m.target.nodeValue = t; }
        else if (m.type === 'childList') m.addedNodes.forEach(walk);
      }
      queueFit();
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', queueFit);
    queueFit();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  root.L = L; root.TR = tr; root.FMT = fmt; root.RULES_TR = P ? P.RULES : null;
})(typeof window !== 'undefined' ? window : globalThis);
