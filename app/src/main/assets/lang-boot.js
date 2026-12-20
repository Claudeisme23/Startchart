/* Picks the language before anything else loads, then loads only that language's pack (lang/<code>.js). */
(function (root) {
  const LIST = [['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['it', 'Italiano'],
    ['ru', 'Русский'], ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '简体中文']];
  const ok = c => LIST.some(l => l[0] === c);
  let code = null;
  try { code = localStorage.getItem('starchart.lang'); } catch (e) {}
  if (!ok(code)) {
    code = 'en';
    const prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
    for (const p of prefs) { const c = String(p || '').toLowerCase().split(/[-_]/)[0]; if (ok(c)) { code = c; break; } }
  }
  root.SC_LANG_LIST = LIST; root.SC_LANG_CODE = code; root.SC_LANG_PACKS = root.SC_LANG_PACKS || {};
  if (code !== 'en') document.write('<script src="lang/' + code + '.js"><\/script>');
})(window);
