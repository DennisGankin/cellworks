#!/usr/bin/env node
/* Headless smoke test:  node tools/smoke.js <levelId> [maxGameSeconds=1500] [--slow]
   Stubs the DOM + canvas, runs the level with a simple bot (clicks every ready station, every clickable token,
   buys every affordable shop item, then calls level.testBot(g) if the level defines one) and reports whether
   the level can be completed, when each objective was reached, and any exception (update AND render are run).
   --slow makes the bot act only every 1.2 s instead of every 0.3 s.
   --human does ONE action (a click or a purchase) every 0.9 s — use this to judge pacing for a real player. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const id = process.argv[2] || 'yeast', maxT = +process.argv[3] || 1500, slow = process.argv.includes('--slow');
const human = process.argv.includes('--human');
/* --audit : plays like --human but goes through g.tap() and checks every tap:
     READY-NO-EFFECT  a machine showed the "!" marker but tapping it changed nothing
     NO-REASON        tapping a machine that is not ready gave no specific reason (add station.why)
     TARGET-BLOCKED   the guided step pointed at a machine that could not be tapped for > 4 s (shows its `why`)
     TARGET-AUTO      the guided step pointed at a machine that already runs by itself */
const audit = process.argv.includes('--audit'); const issues = new Map(); let blockT = 0;
const note = (type, id, extra) => { const k = type + ' ' + id + ' @step' + (g.obj.i + 1); if (!issues.has(k)) issues.set(k, extra || ''); };   // one single action every 0.9 s, like a person tapping: the best proxy for real pacing
function fake() {
  const f = function () { return fake(); };
  return new Proxy(f, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return undefined;
      if (k === 'width' || k === 'height') return 1000;
      if (k === 'children') return [];
      if (k === 'length') return 0;
      if (k === 'getBoundingClientRect') return () => ({ width: 1000, height: 700, left: 0, top: 0 });
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'tagName') return 'DIV';
      if (Object.prototype.hasOwnProperty.call(t, k) && k !== 'name' && k !== 'prototype') return t[k];
      return t[k] = fake();
    },
    set(t, k, v) { try { t[k] = v; } catch (e) {} return true; },
  });
}
global.window = global; global.document = fake(); global.location = { search: '' };
global.localStorage = { getItem: () => null, setItem() {} };
global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => {};
global.confirm = () => true; global.devicePixelRatio = 1;
window.addEventListener = () => {};
for (const f of ['js/engine.js', 'js/draw.js', `js/levels/${id}.js`]) {
  // eslint-disable-next-line no-eval
  (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
}
CG.save.data.muted = true;
const lv = CG.levels.find(l => l.id === id);
if (!lv) { console.error('level not registered:', id); process.exit(2); }
const g = CG.game = new CG.Game(lv); g._modal = false;
let last = -1, steps = 0, acts = 0, idle = 0, taps = 0; const every = slow ? 30 : 8;
try {
  while (g.t < maxT && !g.over) {
    g._modal = false; g._update(0.04); steps++;
    if (steps % 5 === 0) g._render(0.04);
    if (steps % 25 === 0) g._uiTick();
    if (audit) {
      const tg = g.hintTarget && g.stById[g.hintTarget];
      if (tg && !tg.hidden) {
        if (tg.mode && tg.mode(tg, g) === 'auto') note('TARGET-AUTO', tg.id);
        else if (tg.ready && !tg.ready(tg, g)) { blockT += 0.04; if (blockT > 4) note('TARGET-BLOCKED', tg.id, 'why="' + ((tg.why && tg.why(tg, g)) || '') + '"'); } else blockT = 0;
      } else blockT = 0;
      if (steps % 22 === 0) {
        const vis = g.stations.filter(s => !s.hidden && s.onClick), rdy = vis.filter(s => s.ready && s.ready(s, g));
        const toks = g.tokens.filter(t => t.onClick);
        const buy = g.shop.items.filter(it => it.level + it.pending < it.max && it.req(g) === true && g.res.has(it.cost(it.level + it.pending + 1)));
        const hur = vis.filter(s => s.canHurry && s.canHurry(s, g));
        if (toks.length && Math.random() < .5) { const t = toks[Math.random() * toks.length | 0]; t.onClick(t, g); }
        else if (rdy.length && (!buy.length || Math.random() < .7)) { const s = rdy[Math.random() * rdy.length | 0]; g.tap(s); if (!g.lastTap.effect) note('READY-NO-EFFECT', s.id, 'msg="' + g.lastTap.msg + '"'); }
        else if (buy.length) g.shop.buy(buy[Math.random() * buy.length | 0].id);
        else if (hur.length && Math.random() < .6) { const s = hur[Math.random() * hur.length | 0]; g.tap(s); if (!g.lastTap.effect) note('READY-NO-EFFECT', s.id, 'hurry msg="' + g.lastTap.msg + '"'); }
        else if (lv.testBot) lv.testBot(g);
        if (Math.random() < .35) {                       // also poke a machine that is NOT ready and see what it answers
          const nr = vis.filter(s => s.ready && !s.ready(s, g) && !(s.mode && s.mode(s, g) === 'auto'));
          if (nr.length) { const s = nr[Math.random() * nr.length | 0]; g.tap(s); if (!g.lastTap.effect && (!g.lastTap.msg || g.lastTap.msg === 'not ready yet')) note('NO-REASON', s.id); }
        }
      }
    } else if (human) {
      if (steps % 22 === 0) {
        const toks = g.tokens.filter(t => t.onClick), rdy = g.stations.filter(s => !s.hidden && s.ready && s.ready(s, g) && s.onClick);
        const buy = g.shop.items.filter(it => it.level + it.pending < it.max && it.req(g) === true && g.res.has(it.cost(it.level + it.pending + 1)));
        acts++;
        if (toks.length && Math.random() < .6) { const t = toks[Math.random() * toks.length | 0]; t.onClick(t, g); }
        else if (rdy.length && (!buy.length || Math.random() < .7)) { const s = rdy[Math.random() * rdy.length | 0]; s.onClick(s, g); }
        else if (buy.length) g.shop.buy(buy[Math.random() * buy.length | 0].id);
        else {
          const hur = g.stations.filter(s => !s.hidden && s.canHurry && s.canHurry(s, g) && s.onClick);   // tap an automatic machine to hurry it
          if (hur.length && Math.random() < .75) { const s = hur[Math.random() * hur.length | 0]; s.onClick(s, g); taps++; }
          else { idle++; if (lv.testBot) lv.testBot(g); }
        }
      }
    } else if (steps % every === 0) {
      for (const s of g.stations) if (!s.hidden && s.ready && s.ready(s, g) && s.onClick) s.onClick(s, g);
      for (const t of g.tokens.slice()) if (t.onClick) t.onClick(t, g);
      for (const it of g.shop.items) g.shop.buy(it.id);
      if (lv.testBot) lv.testBot(g);
    }
    if (g.obj.i !== last) {
      last = g.obj.i; const o = g.obj.cur();
      console.log(String(Math.round(g.t)).padStart(5) + 's  step ' + (g.obj.i + 1) + '/' + g.obj.list.length + '  ' + (o ? o.text.replace(/<[^>]+>/g, '') : 'ALL DONE') +
        '   [' + g.res.order.map(r => r + '=' + Math.round(g.res.get(r))).join(' ') + ']');
    }
  }
} catch (e) { console.error('EXCEPTION at t=' + g.t.toFixed(1) + 's\n' + e.stack); process.exit(1); }
console.log(g.over ? `\nWON at ${Math.round(g.t)} game-seconds` : `\nNOT completed after ${Math.round(g.t)} game-seconds — stuck at step ${g.obj.i + 1}: ${g.obj.cur() ? g.obj.cur().text : ''}`);
if (human) console.log(`human bot: ${acts} decisions, ${Math.round(100 * idle / Math.max(1, acts))} % with nothing to click, ${Math.round(100 * taps / Math.max(1, acts))} % hurry-taps`);
if (audit) { console.log('\nTAP AUDIT: ' + (issues.size ? issues.size + ' issue(s)' : 'clean')); for (const [k, v] of issues) console.log('  ' + k + (v ? '  ' + v : '')); }
console.log('shop:', g.shop.items.map(i => i.id + ':' + i.level).join(' '));
process.exit(g.over ? 0 : 3);
