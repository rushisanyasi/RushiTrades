/* Rushi Trades. Page behaviour: films, entrances, sessions, reviews, FAQ tabs, tool details. */
const $ = id => document.getElementById(id), RM = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
setTimeout(() => root.classList.add('done'), 3500);

/* smooth wheel scrolling on desktop only; phones keep their native feel */
let lenis = null;
if (FINE && !RM && window.Lenis) { lenis = new Lenis({lerp: .1, anchors: {offset: -70}}); const f = t => { lenis.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
const lock = o => { document.body.classList.toggle('lock', o); if (lenis) o ? lenis.stop() : lenis.start(); };

/* ---------- headings split into words ---------- */
document.querySelectorAll('h2').forEach(h => {
  if (h.closest('dialog')) return; let n = 0;
  const walk = el => [...el.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) return f.append(' '); const o = document.createElement('span'), i = document.createElement('span'); o.className = 'wd'; o.style.setProperty('--w', n++); i.textContent = w; o.append(i); f.append(o); }); c.replaceWith(f); }
    else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(h); h.classList.add('split', 'rv');
});
document.querySelectorAll('.row .n path,.row .n rect').forEach(e => e.setAttribute('pathLength', 1));

/* ---------- entrances ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12, rootMargin: '0px 0px -7% 0px'});
document.querySelectorAll('.rv').forEach(el => { const sib = [...el.parentElement.children].filter(c => c.classList.contains('rv')); el.style.transitionDelay = Math.min(sib.indexOf(el), 5) * 80 + 'ms'; io.observe(el); });

/* ---------- the 2:47 am film ---------- */
const film = $('film');
{
  const cv = film.querySelector('canvas'), stage = $('top'), cue = $('cue'), skip = $('skip'), note = $('note'), ez = x => 1 - (1 - x) ** 4; let api = null, was = -1;
  const T = [...film.querySelectorAll('.t')].map(e => { const l = e.classList.contains('list'); return {e, r: e.dataset.r.split(',').map(Number), L: l && [...e.querySelectorAll('span')], h: e.firstElementChild.firstElementChild, x: l ? [] : [...e.children].slice(1)}; });
  const flat = () => film.classList.add('flat');
  const mv = (q, k, o) => { q.style.transform = `translate3d(0,${(1 - ez(k)) * 118 - o * o * 118}%,0)`; };
  const paint = () => {
    if (film.classList.contains('flat')) return; const b = film.getBoundingClientRect(), p = clamp(-b.top / ((b.height - innerHeight) * .985)); if (api) { api.active(b.bottom > 0); api.set(p); } if (p === was) return; was = p; let s = 0;
    cue.style.display = p > .03 ? 'none' : ''; skip.style.display = p > .03 && p < .9 ? '' : 'none'; note.style.opacity = 1 - clamp((p - .9) / .02);
    T.forEach(({e, r: [a, z], h, x, L}) => { const i = a < 0 ? 1 : clamp((p - a) / (L ? .085 : .022)), o = z > 1 ? 0 : clamp((p - z + .018) / .018), on = i > 0 && o < 1; e.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; if (L) L.forEach((q, n) => mv(q, clamp(i * 4 - n), o)); else { mv(h, i, o); x.forEach((q, n) => { const w = clamp(i * 1.7 - .5 - n * .12) * (1 - clamp(o * 1.8)); q.style.opacity = w; q.style.transform = `translate3d(0,${(1 - w) * 14}px,0)`; }); } s = Math.max(s, Math.min(1, i * 2) * (1 - o)); });
    stage.style.setProperty('--s', Math.max(.35, s));
  };
  const gl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
  if (RM || !gl()) flat();
  else {
    addEventListener('scroll', paint, {passive: true}); addEventListener('resize', () => { was = -1; paint(); }); paint();
    const load = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = no; document.head.append(s); });
    /* the phone carries lettering, so wait for the fonts, but not for long */
    const fonts = Promise.race([Promise.all(['300 100px', '400 30px', '500 30px', '600 30px'].map(w => document.fonts.load(w + ' "Inter Tight"', '2:47 ₹'))), new Promise(r => setTimeout(r, 2000))]).catch(() => {});
    Promise.all([load('night.js'), load('bed.js'), fonts]).then(() => Night.mount(cv, '', true)).then(a => { api = window.__api = a; cv.classList.add('on'); was = -1; paint(); }).catch(e => { console.warn(e); flat(); });
  }
}

/* ---------- things that follow the scroll ---------- */
{
  const p = $('manifesto'), acc = new Set(['wait,', 'then', 'act']);
  p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span class="w${acc.has(w.toLowerCase()) ? ' s' : ''}">${w}</span>`).join(' ');
  const ws = [...p.children], port = document.querySelector('.portrait'), paper = $('reviews'), dial = $('dial'), mega = document.querySelector('.mega');
  /* dial: 90 candles in a circle */
  let s = 5, h = ''; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), d = Math.sin(a), m = 168 + Math.sin(i * .33) * 9 + (r() - .5) * 10, b = 5 + r() * 11, w = b + 3 + r() * 6, l = (q, k) => `<line class="${k}" x1="${(200 + c * (m - q)).toFixed(1)}" y1="${(200 + d * (m - q)).toFixed(1)}" x2="${(200 + c * (m + q)).toFixed(1)}" y2="${(200 + d * (m + q)).toFixed(1)}"/>`; const k = i % 30 === 29 ? 'k' : ''; h += l(w, 'w ' + k) + l(b, k); }
  dial.innerHTML = h; const ls = [...dial.children];
  let q = 0;
  const upd = () => {
    q = 0; const v = innerHeight, box = e => e.getBoundingClientRect(); let b = box(p);
    if (b.top < v && b.bottom > 0) { const n = RM ? 99 : Math.round((v * .8 - b.top) / (b.height + v * .22) * ws.length); ws.forEach((w, i) => w.classList.toggle('on', i < n)); }
    if (RM) { ls.forEach(l => l.classList.add('on')); mega.style.setProperty('--f', 1); ws.forEach(w => w.classList.add('on')); return; }
    b = box(port); if (b.top < v && b.bottom > 0) port.style.setProperty('--d', ((b.top + b.height / 2 - v / 2) / v).toFixed(3));
    b = box(paper); paper.style.setProperty('--o', clamp((v - b.top) / (v * .75)).toFixed(3));
    b = box(dial.parentElement); if (b.top < v && b.bottom > 0) { const k = clamp((v - b.top) / (b.height + v * .1)); dial.style.setProperty('--r', (k * 50 - 40).toFixed(2)); ls.forEach((l, i) => l.classList.toggle('on', i < k * 200)); }
    b = box(mega); mega.style.setProperty('--f', clamp((v - b.top) / (b.height * 1.15)).toFixed(3));
  };
  addEventListener('scroll', () => { q = q || requestAnimationFrame(upd); }, {passive: true}); addEventListener('resize', upd); upd();
}

/* ---------- card light and lean ---------- */
if (FINE && !RM) {
  const c = document.querySelector('.freealgo .card');
  c.addEventListener('pointermove', e => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; c.style.setProperty('--x', x * 100 + '%'); c.style.setProperty('--y', y * 100 + '%'); c.style.setProperty('--rx', ((x - .5) * 3).toFixed(2)); c.style.setProperty('--ry', ((.5 - y) * 2.4).toFixed(2)); });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', 0); c.style.setProperty('--ry', 0); });
}

/* ---------- session clock: follows summer and winter time ---------- */
{
  const S = {syd: ['Sydney', 'Australia/Sydney', 8, 17], tok: ['Tokyo', 'Asia/Tokyo', 9, 18], lon: ['London', 'Europe/London', 8, 17], ny: ['New York', 'America/New_York', 8, 17]};
  const at = (tz, d) => { const o = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric'}).formatToParts(d).map(x => [x.type, x.value])); return [+o.hour + o.minute / 60, o.weekday]; };
  const tick = () => {
    const d = new Date(), [nh, wd] = at('America/New_York', d), shut = wd === 'Sat' || (wd === 'Fri' && nh >= 17) || (wd === 'Sun' && nh < 18);
    const open = shut ? [] : Object.keys(S).filter(k => { const h = at(S[k][1], d)[0]; return h >= S[k][2] && h < S[k][3]; });
    $('sessList').querySelectorAll('span').forEach(s => s.classList.toggle('on', open.includes(s.dataset.s)));
    $('sessClock').innerHTML = '<b>' + new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false}).format(d) + '</b> IST';
    const n = $('sessNow'); n.className = shut ? 'closed' : ''; n.innerHTML = '<span class="sdot"></span>' + (shut ? 'Gold market closed · weekend' : open.length ? '<span class="open">Open now</span> · ' + open.map(k => S[k][0]).join(' + ') : 'Between sessions');
  };
  tick(); setInterval(tick, 30000);
}

/* ---------- nav, phone dock, Telegram button ---------- */
{
  const nav = $('nav'), fab = $('fab'), dock = $('dock'), burger = $('burger'), mm = $('mmenu');
  const scr = () => { nav.classList.toggle('scrolled', scrollY > 20 && (!film || film.getBoundingClientRect().bottom < innerHeight - 40)); const past = film.getBoundingClientRect().bottom < innerHeight * .9; fab.classList.toggle('show', past); dock.classList.toggle('show', past); dock.inert = !past; };
  addEventListener('scroll', scr, {passive: true}); scr();
  const set = o => { nav.classList.toggle('open', o); mm.inert = !o; burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); lock(o); };
  const isOpen = () => nav.classList.contains('open'), close = () => { set(false); if (history.state && history.state.menu) history.back(); };
  mm.inert = true;
  burger.onclick = () => { if (isOpen()) return close(); set(true); try { history.pushState({menu: 1}, ''); } catch (e) {} };
  mm.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { set(false); try { history.replaceState(null, ''); } catch (e) {} }));
  addEventListener('popstate', () => isOpen() && set(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { close(); burger.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 1000 && isOpen()) close(); });
}

/* ---------- reviews: buttons and drag ---------- */
{
  const tr = $('track'), pv = $('prev'), nx = $('next'), go = d => tr.scrollBy({left: d * (tr.querySelector('.quote').offsetWidth + 18), behavior: RM ? 'auto' : 'smooth'});
  nx.onclick = () => go(1); pv.onclick = () => go(-1);
  const upd = () => { pv.style.opacity = tr.scrollLeft < 8 ? .3 : 1; nx.style.opacity = tr.scrollLeft + tr.clientWidth > tr.scrollWidth - 8 ? .3 : 1; }; tr.addEventListener('scroll', upd, {passive: true}); upd();
  let x = 0, l = 0, on = false;
  tr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; on = true; x = e.clientX; l = tr.scrollLeft; });
  addEventListener('pointermove', e => { if (!on) return; if (Math.abs(e.clientX - x) > 4) tr.classList.add('drag'); tr.scrollLeft = l - (e.clientX - x); });
  addEventListener('pointerup', () => { on = false; tr.classList.remove('drag'); });
}

/* ---------- FAQ tabs, and the India link opens its answer ---------- */
{
  const tabs = [...document.querySelectorAll('.tabs button')];
  const pick = k => { tabs.forEach(x => { const on = x.dataset.t === k; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; }); $('p-ind').hidden = k !== 'ind'; $('p-algo').hidden = k !== 'algo'; };
  tabs.forEach((b, i) => { b.onclick = () => pick(b.dataset.t); b.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[1 - i]; pick(n.dataset.t); n.focus(); } }; });
  const india = () => { pick('algo'); $('india').open = true; };
  document.querySelectorAll('a[href="#india"]').forEach(a => a.addEventListener('click', india)); if (location.hash === '#india') india();
}

/* ---------- product details ---------- */
const BUY='https://superprofile.bio/vp/rushitrades';
// Elite Liquidity Bot: set to true on launch day. The pill becomes New and the button goes to the bundle link.
const LIQ_LIVE=false;
const FORM='https://forms.gle/aYCPpiXSLwxcCtxc7';
const RISK='No product removes risk. ';
const DISC='No profit is guaranteed. Leverage is used in currency and gold trading, past performance cannot guarantee future results, and your capital can be at risk';
const PD={
hedge:{tag:'Free · Copy trading',title:'Hedge Algo',link:FORM,cta:'Register for free',
 sum:'My main algo, free for everyone. It takes hedge trades based on reversal and institutional strategies. You open an account through my referral link, deposit, and copy its trades.',
 facts:[['Cost','Free'],['Profit share','None'],['VPS','Not needed'],['Strategy','Reversal + institutional']],
 gets:['No upfront fee and no profit sharing','No VPS and nothing to install: trades copy into your account','Hedge trades based on reversal and institutional strategies','Open to everyone'],
 steps:['Register with the free form','Open an account under my referral link and deposit','Start copy trading: the algo’s trades copy into your account'],
 best:'Anyone who wants to try algo trading without paying for software, a VPS or profit sharing.',
 note:'It is free because you open your trading account through my referral link. Copy trading copies losses as well as profits. '+DISC+'.'},
scalp:{tag:'New · TradingView indicator',title:'Elite Liquidity Scalping Indicator',bundle:1,
 sum:'A liquidity-based scalping indicator, and the one I use for live trading on YouTube, so you can watch it on real charts before you decide.',
 facts:[['Platform','TradingView'],['Style','Liquidity scalping'],['See it','On YouTube Live'],['Included','In the bundle']],
 gets:['Liquidity-based scalping setups on your chart','The same indicator I trade with on YouTube Live','Built for fast, intraday decisions','Included in the all-in-one bundle'],
 steps:['Add it to your TradingView chart','Wait for a liquidity setup to form','Check the context, size your risk and take the trade'],
 best:'Active intraday traders who want to scalp around liquidity and can watch the chart.',
 note:RISK+'Scalping is fast, and spreads and slippage matter more on short timeframes.'},
alpha:{tag:'New release · TradingView indicator',title:'Elite Alpha Indicator',bundle:1,
 sum:'An institutional opportunity-based system that gives you non-repaint entry limits in advance, so you can plan the trade before price gets there.',
 facts:[['Platform','TradingView'],['Gives you','Entry limits + alerts'],['Included','In the bundle']],
 gets:['Entry limits shown in advance, built to not repaint','Real-time alerts, so you don’t have to stare at the chart','Clear levels to plan your risk around','Runs inside your own TradingView account'],
 steps:['Add the indicator to your TradingView chart','Wait for an alert and review the planned entry','Manage your risk, then place your order'],
 best:'Traders who like to plan limit entries ahead of time instead of chasing price.',
 note:RISK+'Start on a demo or with small size, and always use a stop loss.'},
signal:{tag:'TradingView indicator',title:'Elite Signal Indicator',bundle:1,
 sum:'Built natively on Pine Script v5, it filters market noise and plots buy and sell setups with take profit and stop loss marked directly on your chart.',
 facts:[['Platform','TradingView'],['Markets','Gold, NIFTY, forex'],['Included','In the bundle']],
 gets:['Buy and sell signals with TP and SL already drawn','Noise filtering, so you wait for cleaner setups','Used by members on XAUUSD, NIFTY, midcap futures and forex','Used on lower timeframes such as 1m and 5m'],
 steps:['Add it to your chart and pick your market','When a signal appears, check the setup and context','Use the marked SL and TP, and size your risk'],
 best:'Traders with a job or limited screen time who want clear entries and defined risk.',
 note:'It’s a tool, not a magic button. Risk management is still your job, and losing trades will happen.'},
zones:{tag:'Free · TradingView indicator',title:'Institutional Zones Mapper',link:'https://t.me/rushitradess/2057',cta:'Get it free',
 sum:'An automated tool that maps hidden supply, demand and key institutional liquidity levels directly on your charts.',
 facts:[['Platform','TradingView'],['Cost','Free'],['Shows','Supply & demand zones']],
 gets:['Supply, demand and key reversal zones drawn for you','Free to use','A clear map of where price may react','Pairs well with the Elite Signal Indicator'],
 steps:['Add it to your chart','Mark the zones near current price','Plan trades around them, with your own confirmation'],
 best:'Anyone who wants to see key levels without drawing them by hand.',
 note:'Zones show areas where price may react. They are not guaranteed turning points.'},
botliq:{tag:(LIQ_LIVE?'New':'Launching soon')+' · MT5 algo',title:'Elite Liquidity Bot',bundle:1,link:LIQ_LIVE?BUY:'https://t.me/rushitradess',cta:LIQ_LIVE?'Get access today':'Get notified on Telegram',
 sum:'A liquidity-concept bot, built for gold first and also usable on Bitcoin. It takes only about 2 to 3 trades a day, each with a tight stop loss and a defined take profit, and its lot size grows with your account balance automatically.',
 facts:[['Markets','Gold (XAUUSD) first, also BTC'],['Platform','MetaTrader 5'],['Trades per day','About 2 to 3'],['Prop firms','Yes']],
 gets:['Trades on a liquidity concept, built and tuned for gold (XAUUSD) first','Can also run on Bitcoin (BTC)','Every trade has a tight stop loss and a defined take profit','Compounding: lot size grows with your account balance automatically','Low frequency: about 2 to 3 trades a day'],
 steps:['Install it on MT5 and choose gold or BTC','The bot waits for its liquidity setup and places each trade with SL and TP','Run it on a VPS and review the day’s 2 to 3 trades'],
 best:'Traders who want a low-frequency, defined-risk algo for gold, with the option to run it on Bitcoin and let lot size compound with the account.',
 note:'Compounding increases position size as the account grows, which also increases the size of losses. '+DISC+'. Crypto markets trade around the clock and can move sharply. Check that your prop firm allows expert advisors.'},
botalpha:{tag:'Flagship · MT5 algo',title:'Elite Alpha Bot',bundle:1,
 sum:'The flagship bot, built on the logic of the Elite Alpha Indicator. It trades session liquidity and takes only about 1 to 2 trades a day, each with a strict stop loss and target.',
 facts:[['Market','Gold (XAUUSD) only'],['Platform','MetaTrader 5'],['Trades per day','About 1 to 2'],['Prop firms','Yes']],
 gets:['You set your risk percentage and capital sizing, and the bot sizes each trade from it','Places limit orders in advance, never market orders','See your entry, target and stop loss on the MT5 chart or order window before price gets there','Defined entry criteria and risk rules, not rapid-fire grid trading'],
 steps:['Install it on MT5 and set your risk percentage and capital size','The bot places limit orders in advance, and you can see the entry, target and stop','Run it on a VPS and review the day’s 1 to 2 trades'],
 best:'Traders who want a defined-risk, low-frequency gold algo they can see and understand before each trade.',
 note:DISC+'. Check that your prop firm allows expert advisors.'},
botgrid:{tag:'Major bot · MT5 algo',title:'Elite Grid Bot',bundle:1,
 sum:'The major bot of the range. It first identifies the market direction, then trades only that way, averaging with calculated lots if price stretches against it.',
 facts:[['Market','Gold (XAUUSD) only'],['Platform','MetaTrader 5'],['Style','One-direction averaging'],['Prop firms','Yes']],
 gets:['Identifies the bias first, then places trades in that direction only','Averages one way, not on both sides','Starts with a smaller lot, then averages with proper calculated lots as price stretches in reverse','Runs on MetaTrader 5, gold only'],
 steps:['Install it on MT5 and set it up','The bot reads the bias and opens a small first trade','If price stretches against it, it averages with calculated lots in the same direction'],
 best:'Experienced traders who understand averaging strategies and the floating drawdowns that come with them.',
 note:'Grid strategies can hold larger floating losses when price moves against them. '+DISC+' with any grid algo.'},
botnano:{tag:'MT5 algo',title:'Elite Nano Grid Bot',bundle:1,
 sum:'The same strategy and logic as the Elite Grid Bot, with lower lots and a lighter grid.',
 facts:[['Market','Gold (XAUUSD) only'],['Platform','MetaTrader 5'],['Style','One-direction averaging'],['Prop firms','Yes']],
 gets:['Identifies the bias first, then places trades in that direction only','Averages on the reverse stretch, in the same direction','Lower lots and a lighter grid than the Elite Grid Bot','Runs on MetaTrader 5, gold only'],
 steps:['Install it on MT5 and set it up','The bot reads the bias and opens a small first trade','If price stretches against it, it averages in the same direction'],
 best:'Traders who want the Elite Grid logic with lighter sizing.',
 note:DISC+' with any grid algo.'},
bothft:{tag:'MT5 algo · High risk',title:'Elite HFT Grid Bot',bundle:1,
 sum:'A high-frequency grid bot for experienced traders. It opens on a very small timeframe, averages aggressively and keeps its target price much closer.',
 facts:[['Market','Gold (XAUUSD) only'],['Style','High-frequency grid'],['Risk','Very high'],['Prop firms','No']],
 gets:['Opens on a very small timeframe','Averages trades aggressively and keeps the target price close','Uses higher lot sizes: higher reward potential, higher risk','Optional: many traders run it only for selected periods','Results are posted on my other platforms'],
 steps:['Install it on MT5 and use a fast VPS','Run it for a selected period rather than all the time','Watch it closely and keep your risk in check'],
 best:'Experienced traders who accept higher risk for higher reward and can monitor it.',
 note:'With higher reward comes higher risk. It is not meant for prop firm accounts. '+DISC+'.'}
};
if (LIQ_LIVE) $('liqpill').textContent = 'New';
{
  const dlg = $('pd'), box = $('pd-body');
  const ARW = '<span class="ar"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8h10M9 4l4 4-4 4"/></svg></span>';
  /* opening adds a history step, so the phone's Back button closes the panel instead of leaving the site */
  const open = (k, push) => {
    const p = PD[k]; if (!p || dlg.open) return;
    box.innerHTML = '<button class="pd-x" type="button" aria-label="Close">&times;</button><div class="pd-in" tabindex="0" data-lenis-prevent>'
      + '<span class="pd-tag">' + p.tag + '</span><h3 id="pd-title">' + p.title + '</h3><p class="sum">' + p.sum + '</p>'
      + '<div class="kf">' + p.facts.map(f => '<div><small>' + f[0] + '</small><b>' + f[1] + '</b></div>').join('') + '</div>'
      + '<h4>What you get</h4><ul class="ck">' + p.gets.map(x => '<li>' + x + '</li>').join('') + '</ul>'
      + '<h4>How it works</h4><div class="steps">' + p.steps.map(x => '<div>' + x + '</div>').join('') + '</div>'
      + '<h4>Best for</h4><p class="best">' + p.best + '</p><div class="good"><b>Good to know:</b> ' + p.note + '</div>'
      + (p.bundle ? '<p class="inc">Included in the all-in-one bundle with every indicator and algo.</p>' : '') + '</div>'
      + '<div class="pd-cta"><a class="btn" href="' + (p.link || BUY) + '" target="_blank" rel="noopener">' + (p.cta || 'Get access today') + ' ' + ARW + '</a><a class="btn ghost" href="https://t.me/rushitradess" target="_blank" rel="noopener">Ask a question</a></div>';
    dlg.showModal(); lock(true); if (push) try { history.pushState({pd: k}, '', '#tool-' + k); } catch (e) {}
  };
  document.addEventListener('click', e => { const c = e.target.closest('[data-p]'); if (c) return open(c.dataset.p, true); if (e.target.closest('.pd-x') || e.target === dlg) dlg.close(); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('div[data-p]')) { e.preventDefault(); open(e.target.dataset.p, true); } });
  dlg.addEventListener('close', () => { lock(false); try { if (history.state && history.state.pd) history.back(); else if (/^#tool-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (e) {} });
  const sync = () => { const m = location.hash.match(/^#tool-(\w+)$/); if (m) open(m[1]); else if (dlg.open) dlg.close(); };
  addEventListener('popstate', sync); addEventListener('hashchange', sync); sync();
}
