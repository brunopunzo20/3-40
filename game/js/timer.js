/* 3:40 — cosa mostra il timer e quanto batte il cuore. */
var Timer = (function () {
  const HIDE = 300000, GLITCH_END = 290000;
  const pad = n => String(n).padStart(2, '0');
  const GLYPHS = '0123456789#%?!8';
  function display(left, rnd) {
    rnd = rnd || Math.random;
    if (left > HIDE) {
      const sec = Math.floor(left / 1000);
      return { text: pad(Math.floor(sec / 60)) + ':' + pad(sec % 60), mode: 'normal' };
    }
    if (left > GLITCH_END) {
      const g = () => GLYPHS[Math.floor(rnd() * GLYPHS.length)];
      return { text: g() + g() + ':' + g() + g(), mode: 'glitch' };
    }
    return { text: '--:--', mode: 'hidden' };
  }
  const bpm = left => left > HIDE ? 0 : Math.round(140 - (80 * left) / HIDE);
  const api = { display, bpm };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
