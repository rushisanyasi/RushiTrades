/* Gold lot size calculator. Used on the homepage and on the calculator page.
   Maths: 1 standard lot of XAUUSD = 100 oz, so a $1 move = $100 per lot.
   lots = (balance x risk%) / (stop distance x 100), always rounded DOWN to 0.01. */
(() => {
  const $ = id => document.getElementById(id);
  const bal = $('c-bal'), risk = $('c-risk'), stop = $('c-stop'), oz = $('c-oz');
  if (!bal) return;
  const usd = (n, d = 2) => '$' + n.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
  const bars = $('c-bars');
  bars.innerHTML = '<i style="transform:scaleY(0)"></i>'.repeat(11);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try {
    const s = JSON.parse(localStorage.getItem('rt-calc') || 'null');
    if (s) { bal.value = s.b; risk.value = s.r; stop.value = s.s; oz.value = s.o; if (+s.o !== 100) $('c-adv').open = true; }
  } catch (e) {}

  function draw() {
    const b = +bal.value, r = +risk.value, s = +stop.value, o = +oz.value;
    $('c-riskv').textContent = r + '%';
    if (seen) [...bars.children].forEach((el, i) => el.style.transform = 'scaleY(' + (1 - r / 100) ** i + ')');
    $('c-streak').hidden = false;
    const left = (1 - r / 100) ** 10;
    $('c-left').textContent = '10 losses: ' + Math.round(left * 100) + '% left';
    if (!(b > 0 && s > 0 && o > 0)) {
      $('c-lots').textContent = '–';
      $('c-says').textContent = 'Enter your balance and stop distance to see the lot size.';
      return;
    }
    const money = b * r / 100, per = s * o;
    const lots = Math.floor(money / per * 100 + 1e-9) / 100;
    if (lots < .01) {
      const min = per * .01;
      $('c-lots').textContent = '0.00'; $('c-streak').hidden = true;
      $('c-says').textContent = `Too small to trade safely. Even the 0.01 minimum would risk ${usd(min)}, which is ${(min / b * 100).toFixed(1)}% of your account. Skip it, or wait for a setup with a tighter stop.`;
    } else {
      const real = lots * per;
      $('c-lots').textContent = lots.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
      $('c-says').textContent = `If your stop is hit, you lose about ${usd(real)}, or ${(real / b * 100).toFixed(2)}% of your account. Every $1 gold moves is worth ${usd(lots * o)} to you.`;
    }
    $('c-lots').parentElement.classList.toggle('long', $('c-lots').textContent.length > 5);
    try { localStorage.setItem('rt-calc', JSON.stringify({b: bal.value, r: risk.value, s: stop.value, o: oz.value})); } catch (e) {}
  }
  [bal, risk, stop, oz].forEach(e => e.addEventListener('input', draw));
  draw();
  /* first view: bars grow, one loss after another */
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect(); seen = true;
    if (!RM) [...bars.children].forEach((b, i) => { b.style.transitionDelay = i * 60 + 'ms'; });
    draw(); setTimeout(() => [...bars.children].forEach(b => { b.style.transitionDelay = ''; }), 1400);
  }, {threshold: .3}).observe(bars);
})();
