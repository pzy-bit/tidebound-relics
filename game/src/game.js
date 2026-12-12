// Tidebound Relics — run state, combat engine, map, rewards, rendering.
// A complete roguelike deckbuilder: climb 8 floors, draft cards and relics,
// read enemy intents, and defeat the Lantern Warden. Offline, no assets.
import { CARDS, STARTER_DECK, upgraded, ENEMIES, RELICS, EVENTS } from './data.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);

// ---------- seeded RNG (same seed = same run) ----------
let rngState = 1;
function seedRng(n) { rngState = (n >>> 0) || 1; }
function rand() { rngState ^= rngState << 13; rngState ^= rngState >> 17; rngState ^= rngState << 5; return ((rngState >>> 0) / 4294967296); }
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = arr => arr[Math.floor(rand() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- sound: tiny WebAudio blips ----------
let audioCtx = null, soundOn = true;
function tone(freq, dur = 0.12, type = 'sine', gain = 0.06) {
  if (!soundOn) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* audio is decoration */ }
}
const sfx = {
  card: () => tone(620, .09, 'triangle'), hit: () => tone(150, .16, 'sawtooth', .08),
  block: () => tone(330, .12, 'square', .04), hurt: () => tone(110, .22, 'sawtooth', .09),
  gold: () => { tone(990, .09, 'sine'); setTimeout(() => tone(1320, .14, 'sine'), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .22, 'triangle', .07), i * 110)),
  lose: () => [392, 311, 233, 155].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .07), i * 150)),
};

// ---------- run state ----------
const DIFFS = [
  {name: 'Calm Seas', hpMul: 0.85, dmgMul: 0.85, heroHp: 80},
  {name: 'High Tide', hpMul: 1.0, dmgMul: 1.0, heroHp: 72},
  {name: 'The Abyss', hpMul: 1.22, dmgMul: 1.18, heroHp: 66},
];
let G = null;          // whole run
let C = null;          // current combat
let difficulty = 1;

function newRun(seed) {
  seedRng(seed);
  const d = DIFFS[difficulty];
  G = {
    seed, diff: difficulty, hp: d.heroHp, maxHp: d.heroHp, gold: 99,
    deck: STARTER_DECK.map(id => ({id, up: false})),
    relics: [], floor: 0, row: -1, nodeId: null, visited: new Set(),
    map: buildMap(), stats: {battles: 0, elites: 0, cardsPlayed: 0, dmgDealt: 0, goldEarned: 0, turns: 0},
    over: false,
  };
  C = null;
  renderTop(); showMap();
  log('');
}

// Map: 7 rows of choices + the Warden. Row 0 is always a battle.
function buildMap() {
  const rows = [];
  const kinds = ['battle', 'battle', 'battle', 'event', 'shop', 'rest', 'elite'];
  for (let r = 0; r < 7; r++) {
    const n = r === 6 ? 2 : 3;
    const row = [];
    for (let i = 0; i < n; i++) {
      let kind = r === 0 ? 'battle' : pick(kinds);
      if (r === 3 && i === 1) kind = 'rest';            // mid-tower breather
      if (r === 6) kind = i === 0 ? 'elite' : 'rest';   // last choice before boss
      row.push({id: `${r}-${i}`, row: r, kind});
    }
    rows.push(row);
  }
  rows.push([{id: '7-0', row: 7, kind: 'boss'}]);
  return rows;
}
const NODE_ICON = {battle: '⚔', elite: '♜', rest: '☕', shop: '⚖', event: '✦', boss: '☠'};
const NODE_NAME = {battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Merchant', event: 'Event', boss: 'Warden'};

// ---------- helpers ----------
const hasRelic = id => G.relics.some(r => r.id === id);
function cardOf(inst) { const base = CARDS[inst.id]; return inst.up ? upgraded(base) : base; }
function show(id) {
  for (const s of ['#screen-title', '#screen-map', '#screen-combat', '#screen-panel'])
    $(s).classList.toggle('hidden', s !== id);
}
function log(msg) { $('#log').textContent = msg; }
function banner(text) {
  const b = $('#banner'); b.textContent = text; b.classList.remove('hidden');
  setTimeout(() => b.classList.add('hidden'), 1150);
}
function renderTop() {
  if (!G) return;
  $('#stat-hp').innerHTML = `♥ <b>${Math.max(0, G.hp)}/${G.maxHp}</b>`;
  $('#stat-gold').innerHTML = `● <b>${G.gold}</b>`;
  $('#stat-floor').innerHTML = `⌂ <b>Floor ${Math.min(8, G.row + 2)} / 8</b>`;
  $('#stat-seed').innerHTML = `⚄ <b>${G.seed}</b>`;
  $('#deck-count').textContent = G.deck.length;
  $('#relic-bar').innerHTML = G.relics.map(r =>
    `<span class="relic" title="${r.name}: ${r.text}">${r.icon}</span>`).join('');
}
function gainGold(n) {
  if (n > 0 && hasRelic('coin')) n = Math.round(n * 1.25);
  G.gold = Math.max(0, G.gold + n);
  if (n > 0) G.stats.goldEarned += n;
  renderTop();
}
function heal(n) { G.hp = Math.min(G.maxHp, G.hp + n); renderTop(); }
function cardEl(inst, cls = '') {
  const c = cardOf(inst);
  const el = document.createElement('div');
  el.className = `card ${c.type} ${c.up ? 'upgraded' : ''} ${cls}`;
  el.innerHTML = `<span class="cost">${c.cost}</span><span class="rarity">${c.rarity.toUpperCase()}</span>
    <h4>${c.name}</h4><div class="art">${c.art}</div>
    <div class="type">${c.type}</div><p>${c.text}</p>`;
  return el;
}
function randomCardId(rareBoost = 0) {
  const pool = Object.entries(CARDS).filter(([, c]) => c.rarity !== 'starter');
  const weights = {common: 62, uncommon: 30, rare: 8 + rareBoost};
  let total = pool.reduce((s, [, c]) => s + weights[c.rarity], 0), roll = rand() * total;
  for (const [id, c] of pool) { roll -= weights[c.rarity]; if (roll <= 0) return id; }
  return pool[0][0];
}
function gainRelic() {
  const left = RELICS.filter(r => !hasRelic(r.id));
  if (!left.length) { gainGold(60); return null; }
  const r = pick(left);
  G.relics.push(r);
  if (r.id === 'heart') { G.maxHp += 14; heal(14); }
  renderTop();
  return r;
}

// ---------- map screen ----------
function showMap() {
  show('#screen-map');
  $('#map-title').textContent = G.row < 0 ? 'Choose your route up the tower'
    : G.row >= 6 ? 'The Warden\'s lantern burns above…' : 'The tide rises behind you. Climb.';
  const board = $('#map-board'); board.innerHTML = '';
  for (const row of G.map) {
    const rowEl = document.createElement('div');
    rowEl.className = 'map-row'; rowEl.dataset.floor = `FLOOR ${row[0].row + 1}`;
    for (const node of row) {
      const el = document.createElement('button');
      const open = node.row === G.row + 1;
      el.className = `node ${node.kind === 'boss' ? 'boss' : ''} ${open ? 'open' : ''} ` +
        `${G.visited.has(node.id) ? 'done' : ''} ${G.nodeId === node.id ? 'current' : ''}`;
      el.innerHTML = `${NODE_ICON[node.kind]}<small>${NODE_NAME[node.kind]}</small>`;
      el.title = NODE_NAME[node.kind];
      if (open) el.onclick = () => enterNode(node);
      rowEl.appendChild(el);
    }
    board.appendChild(rowEl);
  }
  renderTop();
}
function enterNode(node) {
  G.row = node.row; G.nodeId = node.id; G.visited.add(node.id);
  tone(440, .1, 'triangle');
  if (node.kind === 'battle') startCombat(encounterFor(node.row, false), false);
  else if (node.kind === 'elite') startCombat(encounterFor(node.row, true), true);
  else if (node.kind === 'boss') startCombat(['warden'], false, true);
  else if (node.kind === 'rest') showRest();
  else if (node.kind === 'shop') showShop();
  else showEvent();
  renderTop();
}
function encounterFor(row, elite) {
  if (elite) return [pick(['golem', 'wraith', 'angler'])];
  const early = [['crab'], ['eel'], ['crab', 'eel']];
  const mid = [['siren'], ['barnacle'], ['eel', 'eel'], ['angler'], ['crab', 'siren']];
  const late = [['wraith'], ['barnacle', 'eel'], ['siren', 'angler'], ['golem'], ['wraith', 'crab']];
  return pick(row <= 1 ? early : row <= 4 ? mid : late);
}

// ---------- combat ----------
function makeEnemy(id) {
  const base = ENEMIES[id], d = DIFFS[G.diff];
  const hp = Math.round(ri(base.hp[0], base.hp[1]) * d.hpMul * (1 + G.row * 0.04));
  return {id, name: base.name, art: base.art, boss: !!base.boss, hp, maxHp: hp,
          block: 0, str: 0, vuln: 0, weak: 0, burn: hasRelic('ember') ? 3 : 0,
          intent: null, charged: false, dead: false};
}
function startCombat(ids, elite = false, boss = false) {
  C = {
    enemies: ids.map(makeEnemy), elite, boss, turn: 0, energy: 3, maxEnergy: 3,
    drawPile: shuffle([...G.deck]), hand: [], discard: [], exhaust: [],
    heroBlock: hasRelic('anchor') ? 8 : 0, heroStr: hasRelic('lens') ? 1 : 0,
    heroVuln: 0, heroWeak: 0, retainBlock: false, bonusEnergy: 0,
    target: 0, busy: false,
  };
  for (const e of C.enemies) rollIntent(e);
  show('#screen-combat');
  banner(boss ? '☠ THE WARDEN ☠' : elite ? '♜ ELITE ♜' : '⚔ BATTLE ⚔');
  tone(boss ? 98 : 196, .35, 'sawtooth', .07);
  startTurn(true);
}
function rollIntent(e) {
  const base = ENEMIES[e.id];
  let moves = base.moves;
  if (e.charged) { e.intent = {kind: 'attack', dmg: e.boss ? 30 : 20, charged: true}; return; }
  const total = moves.reduce((s, m) => s + m.w, 0);
  let roll = rand() * total;
  for (const m of moves) { roll -= m.w; if (roll <= 0) { e.intent = m; return; } }
  e.intent = moves[0];
}
function intentText(e) {
  const m = e.intent, d = DIFFS[G.diff];
  if (!m) return '';
  if (m.kind === 'attack') {
    let dmg = Math.round((m.dmg + e.str) * d.dmgMul);
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    return `⚔ ${dmg}${m.hits ? ` × ${m.hits}` : ''}${m.charged ? ' ⚡' : ''}`;
  }
  if (m.kind === 'block') return `🛡 ${m.amt}`;
  if (m.kind === 'buff') return `💪 +${m.str} Str`;
  if (m.kind === 'debuff') return `🌀 ${m.vuln ? 'Vuln ' : ''}${m.weak ? 'Weak' : ''}`;
  if (m.kind === 'charge') return '⚡ charging…';
  return '';
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = shuffle(C.discard); C.discard = [];
      log('Discard pile shuffled back into your deck.');
    }
    if (C.hand.length < 10) C.hand.push(C.drawPile.pop());
  }
}
function startTurn(first = false) {
  C.turn++; G.stats.turns++;
  C.maxEnergy = 3 + C.bonusEnergy;
  C.energy = C.maxEnergy + (first && hasRelic('key') ? 1 : 0);
  if (!first && !C.retainBlock) C.heroBlock = 0;
  if (C.heroVuln > 0) C.heroVuln--;
  if (C.heroWeak > 0) C.heroWeak--;
  drawCards(5 + (hasRelic('compass') ? 1 : 0));
  log(first ? 'Your move, Keeper. Read their intents.' : `Turn ${C.turn}. The lantern gutters…`);
  renderCombat();
}
function floater(anchorEl, text, cls = '') {
  const arena = $('#arena'), f = document.createElement('div');
  f.className = `floater ${cls}`; f.textContent = text;
  const a = arena.getBoundingClientRect(), r = anchorEl.getBoundingClientRect();
  f.style.left = `${r.left - a.left + r.width / 2 - 18 + ri(-16, 16)}px`;
  f.style.top = `${r.top - a.top + 46}px`;
  $('#floaters').appendChild(f);
  setTimeout(() => f.remove(), 1100);
}
function enemyEl(i) { return document.querySelectorAll('#enemy-zone .enemy')[i]; }

function damageEnemy(e, raw) {
  let dmg = raw + C.heroStr;
  if (C.heroWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; G.stats.dmgDealt += dmg;
  const el = enemyEl(C.enemies.indexOf(e));
  if (el) {
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
    floater(el, blocked && !dmg ? `🛡 ${blocked}` : `-${dmg}`, blocked && !dmg ? 'blocked' : '');
  }
  if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; sfx.win(); log(`${e.name} dissolves into foam.`); }
  return dmg;
}
function damageHero(raw, source) {
  let dmg = raw;
  if (C.heroVuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(C.heroBlock, dmg);
  C.heroBlock -= blocked; dmg -= blocked;
  G.hp -= dmg;
  const el = $('#hero');
  el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  floater(el, blocked && !dmg ? `🛡 ${blocked}` : `-${dmg}`, blocked && !dmg ? 'blocked' : '');
  if (dmg > 0) sfx.hurt(); else sfx.block();
  renderTop();
  return dmg;
}

function playCard(handIndex) {
  if (!C || C.busy || G.over) return;
  const inst = C.hand[handIndex];
  if (!inst) return;
  const card = cardOf(inst);
  if (card.cost > C.energy) { log('Not enough energy.'); tone(180, .1, 'square', .04); return; }
  C.energy -= card.cost;
  C.hand.splice(handIndex, 1);
  G.stats.cardsPlayed++;
  const f = card.fx;
  const targets = f.all ? C.enemies.filter(e => !e.dead)
    : [C.enemies[C.target]?.dead ? C.enemies.find(e => !e.dead) : C.enemies[C.target]].filter(Boolean);
  sfx.card();
  if (f.dmg) for (const e of targets) for (let h = 0; h < (f.hits || 1); h++) if (!e.dead) damageEnemy(e, f.dmg);
  if (f.dmg) sfx.hit();
  if (f.vuln) for (const e of targets) e.vuln += f.vuln;
  if (f.weak) for (const e of targets) e.weak += f.weak;
  if (f.burn) for (const e of targets) e.burn += f.burn;
  if (f.block) { C.heroBlock += f.block; sfx.block(); floater($('#hero'), `🛡 +${f.block}`, 'blocked'); }
  if (f.strength) { C.heroStr += f.strength; floater($('#hero'), `💪 +${f.strength}`, 'good'); }
  if (f.retainBlock) C.retainBlock = true;
  if (f.energyPerTurn) C.bonusEnergy += f.energyPerTurn;
  if (f.energy) C.energy += f.energy;
  if (f.heal) { heal(f.heal); floater($('#hero'), `♥ +${f.heal}`, 'good'); }
  if (f.gold) { gainGold(f.gold); sfx.gold(); }
  if (f.selfDmg) damageHero(f.selfDmg, card.name);
  if (f.draw) drawCards(f.draw);
  (f.exhaust || card.type === 'power' ? C.exhaust : C.discard).push(inst);
  log(`Played ${card.name}.`);
  renderCombat();
  checkCombatEnd();
}

function endTurn() {
  if (!C || C.busy || G.over) return;
  C.busy = true;
  C.discard.push(...C.hand); C.hand = [];
  renderCombat();
  log('The tide moves…');
  let delay = 420;
  for (const e of C.enemies) {
    if (e.dead) continue;
    setTimeout(() => enemyAct(e), delay); delay += 620;
  }
  setTimeout(() => {
    C.busy = false;
    if (G.hp <= 0) return gameOver(false);
    if (checkCombatEnd()) return;
    for (const e of C.enemies) {
      if (e.vuln > 0) e.vuln--;
      if (e.weak > 0) e.weak--;
      e.block = 0;
      if (!e.dead) rollIntent(e);
    }
    startTurn();
  }, delay + 260);
}
function enemyAct(e) {
  if (e.dead || G.over) return;
  if (e.burn > 0) {
    e.hp -= e.burn;
    const el = enemyEl(C.enemies.indexOf(e));
    if (el) floater(el, `🔥 -${e.burn}`, 'gold');
    e.burn = Math.max(0, e.burn - 1);
    if (e.hp <= 0) { e.dead = true; e.hp = 0; log(`${e.name} burns away.`); renderCombat(); return; }
  }
  const m = e.intent, d = DIFFS[G.diff];
  if (m.kind === 'attack') {
    let dmg = Math.round((m.dmg + e.str) * d.dmgMul);
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    for (let h = 0; h < (m.hits || 1); h++) damageHero(dmg, e.name);
    log(`${e.name} strikes for ${dmg}${m.hits ? ` × ${m.hits}` : ''}.`);
    e.charged = false;
  } else if (m.kind === 'block') { e.block += m.amt; log(`${e.name} braces behind ${m.amt} Block.`); }
  else if (m.kind === 'buff') { e.str += m.str; log(`${e.name} swells with power (+${m.str} Strength).`); }
  else if (m.kind === 'debuff') {
    if (m.vuln) C.heroVuln += m.vuln;
    if (m.weak) C.heroWeak += m.weak;
    log(`${e.name}'s curse settles on you.`);
  } else if (m.kind === 'charge') { e.charged = true; log(`${e.name} is charging a devastating blow!`); tone(880, .25, 'sine', .05); }
  renderCombat();
}
function checkCombatEnd() {
  if (!C) return false;
  if (G.hp <= 0) { gameOver(false); return true; }
  if (C.enemies.every(e => e.dead)) {
    const wasBoss = C.boss, wasElite = C.elite;
    C = null;
    G.stats.battles++; if (wasElite) G.stats.elites++;
    if (hasRelic('flask')) heal(3);
    sfx.win();
    if (wasBoss) gameOver(true);
    else showReward(wasElite);
    return true;
  }
  return false;
}

// ---------- combat rendering ----------
function creatureSvg(e) {
  const [body, accent, glyph] = e.art;
  const spikes = e.boss ? '<path d="M28 34 L14 8 L42 24 M92 34 L106 8 L78 24" fill="' + accent + '"/>' : '';
  return `<svg class="portrait" viewBox="0 0 120 140" aria-label="${e.name}">
    ${spikes}
    <ellipse cx="60" cy="118" rx="42" ry="10" fill="#000" opacity=".35"/>
    <path d="M60 16 Q104 30 100 82 Q96 124 60 128 Q24 124 20 82 Q16 30 60 16Z" fill="${body}"/>
    <path d="M60 16 Q88 28 86 78 Q84 116 60 128 Q36 116 34 78 Q32 28 60 16Z" fill="${accent}" opacity=".28"/>
    <circle cx="44" cy="58" r="8" fill="#fff"/><circle cx="76" cy="58" r="8" fill="#fff"/>
    <circle cx="46" cy="60" r="4" fill="#111827"/><circle cx="74" cy="60" r="4" fill="#111827"/>
    <path d="M42 92 Q60 80 78 92" stroke="#111827" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M48 88 l4 8 M60 86 l0 9 M72 88 l-4 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <text x="60" y="42" font-size="27" text-anchor="middle">${glyph}</text>
  </svg>`;
}
function badgesFor(o, isHero) {
  const b = [];
  const block = isHero ? C.heroBlock : o.block;
  if (block > 0) b.push(`<span class="badge block">🛡 ${block}</span>`);
  const str = isHero ? C.heroStr : o.str;
  if (str) b.push(`<span class="badge buff">💪 ${str}</span>`);
  const vuln = isHero ? C.heroVuln : o.vuln, weak = isHero ? C.heroWeak : o.weak;
  if (vuln > 0) b.push(`<span class="badge debuff">◎ Vuln ${vuln}</span>`);
  if (weak > 0) b.push(`<span class="badge debuff">🌀 Weak ${weak}</span>`);
  if (!isHero && o.burn > 0) b.push(`<span class="badge debuff">🔥 Burn ${o.burn}</span>`);
  if (isHero && C.retainBlock) b.push('<span class="badge buff">🚢 Hull</span>');
  return b.join('');
}
function renderCombat() {
  if (!C) return;
  const hero = $('#hero');
  hero.querySelector('.hpfill').style.width = `${Math.max(0, G.hp / G.maxHp * 100)}%`;
  hero.querySelector('.hptext').textContent = `${Math.max(0, G.hp)} / ${G.maxHp}`;
  hero.querySelector('.badges').innerHTML = badgesFor(null, true);
  const zone = $('#enemy-zone'); zone.innerHTML = '';
  C.enemies.forEach((e, i) => {
    const el = document.createElement('div');
    el.className = `fighter enemy ${e.dead ? 'dead' : ''} ${i === C.target && !e.dead ? 'marked' : ''}`;
    const calm = e.intent && e.intent.kind !== 'attack';
    el.innerHTML = `<div class="intent-slot">${e.dead ? '' :
        `<span class="intent ${calm ? 'calm' : ''}" title="Intent: what it will do next">${intentText(e)}</span>`}</div>
      ${creatureSvg(e)}
      <div class="fighter-name">${e.name}</div>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
      <span class="hptext">${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      <div class="badges">${badgesFor(e, false)}</div>`;
    el.onclick = () => { if (!e.dead) { C.target = i; tone(520, .06, 'triangle'); renderCombat(); } };
    zone.appendChild(el);
  });
  $('#energy-num').textContent = `${C.energy}/${C.maxEnergy}`;
  document.querySelector('#pile-draw b').textContent = C.drawPile.length;
  document.querySelector('#pile-discard b').textContent = C.discard.length;
  const hand = $('#hand'); hand.innerHTML = '';
  C.hand.forEach((inst, i) => {
    const el = cardEl(inst, cardOf(inst).cost > C.energy ? 'unplayable' : '');
    el.title = `Press ${i + 1} or click to play`;
    el.onclick = () => playCard(i);
    hand.appendChild(el);
  });
  $('#btn-end').disabled = C.busy;
  renderTop();
}

// ---------- panels: reward / rest / shop / event / end ----------
function panel(title, sub) {
  show('#screen-panel');
  $('#panel-title').innerHTML = title;
  $('#panel-sub').innerHTML = sub;
  $('#panel-body').innerHTML = ''; $('#panel-actions').innerHTML = '';
  renderTop();
}
function panelButton(label, fn, cls = 'big') {
  const b = document.createElement('button');
  b.className = cls; b.innerHTML = label; b.onclick = fn;
  $('#panel-actions').appendChild(b); return b;
}
function showReward(elite) {
  const gold = ri(18, 30) + G.row * 4 + (elite ? 35 : 0);
  gainGold(gold); sfx.gold();
  const relic = elite ? gainRelic() : null;
  panel(elite ? '♜ Elite felled!' : '⚔ Victory!',
    `You haul <b style="color:#fbbf24">${gold} gold</b> from the wreckage` +
    (relic ? ` and claim the <b style="color:#fbbf24">${relic.icon} ${relic.name}</b> — ${relic.text.replace(/\.$/,'')}` : '') +
    '.<br>Choose a card for your deck:');
  const choices = shuffle([randomCardId(elite ? 14 : 0), randomCardId(), randomCardId()]);
  for (const id of choices) {
    const el = cardEl({id, up: false}, 'pick');
    el.onclick = () => { G.deck.push({id, up: false}); tone(760, .12, 'triangle'); showMap(); };
    $('#panel-body').appendChild(el);
  }
  panelButton('Skip — keep the deck lean', showMap, 'ghost');
}
function showRest() {
  panel('☕ A dry landing', 'For once, the water is below your boots. The lantern burns steady.');
  const body = $('#panel-body');
  const rest = document.createElement('button'); rest.className = 'choice';
  rest.innerHTML = `<span class="big-ico">🛏️</span><h4>Rest</h4>Heal <b>${Math.round(G.maxHp * 0.3)} HP</b> (30% of max).`;
  rest.onclick = () => { heal(Math.round(G.maxHp * 0.3)); sfx.win(); showMap(); };
  const smith = document.createElement('button'); smith.className = 'choice';
  smith.innerHTML = '<span class="big-ico">🔨</span><h4>Forge</h4>Upgrade a card in your deck, permanently.';
  smith.onclick = () => chooseCard('Choose a card to upgrade', inst => !inst.up, inst => {
    inst.up = true; tone(880, .15, 'triangle'); showMap();
  });
  body.append(rest, smith);
}
function chooseCard(title, filter, fn) {
  panel(title, 'Click a card.');
  const body = $('#panel-body');
  let any = false;
  for (const inst of G.deck) {
    if (!filter(inst)) continue;
    any = true;
    const el = cardEl(inst, 'pick');
    el.onclick = () => fn(inst);
    body.appendChild(el);
  }
  if (!any) body.innerHTML = '<p class="sub">Nothing eligible.</p>';
  panelButton('Back', showMap, 'ghost');
}
function showShop() {
  panel('⚖ The Drowned Merchant', `“Gold spends the same wet or dry.” &nbsp; You carry <b style="color:#fbbf24">${G.gold} gold</b>.`);
  const body = $('#panel-body');
  const row = document.createElement('div'); row.className = 'shop-row';
  const stock = [randomCardId(6), randomCardId(), randomCardId()].map(id => ({
    id, price: {common: ri(45, 60), uncommon: ri(68, 88), rare: ri(130, 160)}[CARDS[id].rarity],
  }));
  const relicPrice = 150;
  const render = () => {
    row.innerHTML = '';
    for (const item of stock) {
      if (item.sold) continue;
      const el = cardEl({id: item.id, up: false}, 'pick');
      el.innerHTML += `<span class="price">● ${item.price}</span>`;
      el.onclick = () => {
        if (G.gold < item.price) { log('Not enough gold.'); return; }
        gainGold(-item.price); G.deck.push({id: item.id, up: false});
        item.sold = true; sfx.gold(); showShopRefresh(render, relicPrice);
      };
      row.appendChild(el);
    }
  };
  body.appendChild(row);
  const acts = $('#panel-actions');
  const relicBtn = document.createElement('button'); relicBtn.className = 'ghost';
  relicBtn.innerHTML = `Buy a mystery relic — ● ${relicPrice}`;
  relicBtn.onclick = () => {
    if (G.gold < relicPrice) { log('Not enough gold.'); return; }
    gainGold(-relicPrice); const r = gainRelic(); sfx.gold();
    relicBtn.disabled = true;
    relicBtn.innerHTML = r ? `${r.icon} ${r.name} claimed!` : 'No relics left — gold refunded in spirit.';
    renderTop();
  };
  const removeBtn = document.createElement('button'); removeBtn.className = 'ghost';
  removeBtn.innerHTML = 'Remove a card from your deck — ● 75';
  removeBtn.onclick = () => {
    if (G.gold < 75) { log('Not enough gold.'); return; }
    chooseCard('Choose a card to remove', () => true, inst => {
      gainGold(-75); G.deck.splice(G.deck.indexOf(inst), 1); showMap();
    });
  };
  acts.append(relicBtn, removeBtn);
  panelButton('Leave the shop →', showMap);
  render();
}
function showShopRefresh(render) {
  $('#panel-sub').innerHTML = `“A fine choice.” &nbsp; You carry <b style="color:#fbbf24">${G.gold} gold</b>.`;
  render(); renderTop();
}
function showEvent() {
  const ev = pick(EVENTS);
  panel(`${ev.icon} ${ev.title}`, ev.body);
  const body = $('#panel-body');
  for (const ch of ev.choices) {
    const b = document.createElement('button'); b.className = 'choice';
    b.innerHTML = `<h4>${ch.label}</h4>${ch.detail}`;
    if (ch.needGold && G.gold < ch.needGold) { b.disabled = true; b.style.opacity = .45; }
    b.onclick = () => applyEventFx(ch.fx);
    body.appendChild(b);
  }
}
function applyEventFx(fx) {
  if (fx.heal) heal(fx.heal);
  if (fx.gold) gainGold(fx.gold);
  if (fx.selfDmg) { G.hp -= fx.selfDmg; renderTop(); if (G.hp <= 0) return gameOver(false); }
  if (fx.relic) gainRelic();
  if (fx.card) G.deck.push({id: fx.card, up: false});
  if (fx.removeRandom && G.deck.length > 5) G.deck.splice(ri(0, G.deck.length - 1), 1);
  if (fx.upgradeRandom) {
    const plain = G.deck.filter(i => !i.up);
    if (plain.length) pick(plain).up = true;
  }
  sfx.gold();
  if (fx.eliteFight) startCombat(encounterFor(G.row, true), true);
  else showMap();
}
function gameOver(won) {
  G.over = true; C = null;
  if (won) { sfx.win(); gainGold(0); } else sfx.lose();
  const s = G.stats;
  const score = s.battles * 100 + s.elites * 250 + G.deck.length * 15 + G.relics.length * 120 +
    (won ? 1000 + G.hp * 10 : G.row * 60);
  panel(won ? '🗼 The light holds!' : '🌊 The tide takes another keeper',
    won ? 'The Warden\'s lantern gutters out. Dawn breaks over a calm sea — your tower, your light.'
        : `You fell on floor ${G.row + 1}. Somewhere below, your lantern still burns… for now.`);
  $('#panel-body').innerHTML = `
    <div style="width:100%"><div class="end-art">${won ? '🌅' : '🕯️'}</div>
    <div class="stats-grid">
      <div class="stat-box"><b>${score}</b><span>SCORE</span></div>
      <div class="stat-box"><b>${s.battles}</b><span>BATTLES WON</span></div>
      <div class="stat-box"><b>${G.deck.length}</b><span>DECK SIZE</span></div>
      <div class="stat-box"><b>${G.relics.length}</b><span>RELICS</span></div>
      <div class="stat-box"><b>${s.cardsPlayed}</b><span>CARDS PLAYED</span></div>
      <div class="stat-box"><b>${s.dmgDealt}</b><span>DAMAGE DEALT</span></div>
      <div class="stat-box"><b>${s.turns}</b><span>TURNS</span></div>
      <div class="stat-box"><b>${DIFFS[G.diff].name}</b><span>DIFFICULTY</span></div>
    </div></div>`;
  panelButton('⚓ Climb again (new seed)', () => newRun(ri(1000, 999999)));
  panelButton('Retry this seed', () => newRun(G.seed), 'ghost');
  renderTop();
}

// ---------- modal: deck view & help ----------
function openModal(title, html) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = html;
  $('#modal').classList.remove('hidden');
}
function showDeck() {
  if (!G) return;
  const sorted = [...G.deck].sort((a, b) => cardOf(a).cost - cardOf(b).cost || a.id.localeCompare(b.id));
  openModal(`Your deck (${G.deck.length} cards)`, '<div class="deck-grid"></div>');
  const grid = $('#modal-body .deck-grid');
  for (const inst of sorted) grid.appendChild(cardEl(inst));
}
function showHelp() {
  openModal('How to play', `<div class="help-text">
    <p><b>Goal.</b> Climb 8 floors of the drowned tower and defeat <b>The Lantern Warden</b>.</p>
    <p><b>Combat.</b> Each turn you draw 5 cards and gain 3 Energy. Click a card (or press
    <b>1–9</b>) to play it; attacks hit the <b>marked</b> enemy — click an enemy to mark it.
    Press <b>E</b> or End Turn when done. Block absorbs damage and fades next turn.</p>
    <p><b>Intents.</b> The badge above each enemy is exactly what it will do next:
    ⚔ attack, 🛡 block, 💪 buff, 🌀 curse, ⚡ charging a huge blow. Plan around it.</p>
    <p><b>Keywords.</b> <b>Vulnerable</b> +50% damage taken · <b>Weak</b> −25% damage dealt ·
    <b>Burn</b> ticks at the start of the enemy's turn · <b>Strength</b> adds to every hit ·
    <b>Exhaust</b> removes the card for this combat · <b>Powers</b> last the whole fight.</p>
    <p><b>The climb.</b> After each battle draft 1 of 3 cards. Elites drop <b>relics</b> —
    permanent run-changing treasures. Rest to heal or forge (upgrade) a card; merchants sell
    cards, relics and deck-thinning. A lean deck beats a fat one.</p></div>`);
}

// ---------- wiring ----------
function init() {
  const showcase = ['kraken', 'coralwall', 'stormheart', 'leviathan'];
  const tc = $('#title-cards');
  showcase.forEach((id, i) => {
    const el = cardEl({id, up: i === 0});
    el.style.setProperty('--tilt', `${[-7, -2, 3, 8][i]}deg`);
    el.style.setProperty('--lift', `${[10, 0, 0, 10][i]}px`);
    tc.appendChild(el);
  });
  document.querySelectorAll('.diff').forEach(b => b.onclick = () => {
    difficulty = +b.dataset.diff;
    document.querySelectorAll('.diff').forEach(x => x.classList.toggle('selected', x === b));
    tone(520, .08, 'triangle');
  });
  $('#btn-start').onclick = () => { sfx.win(); newRun(params.get('seed') ? +params.get('seed') : ri(1000, 999999)); };
  $('#btn-end').onclick = endTurn;
  $('#btn-deck').onclick = showDeck;
  $('#btn-help').onclick = showHelp;
  $('#btn-map').onclick = () => { if (G && !C) showMap(); else if (G) log('No map mid-battle, Keeper.'); };
  $('#btn-sound').onclick = e => { soundOn = !soundOn; e.target.textContent = soundOn ? '♪' : '∅'; };
  $('#modal-close').onclick = () => $('#modal').classList.add('hidden');
  $('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').classList.add('hidden'); };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $('#modal').classList.add('hidden');
    if (!C || C.busy) return;
    if (e.key >= '1' && e.key <= '9') playCard(+e.key - 1);
    if (e.key.toLowerCase() === 'e' || e.key === 'Enter') endTurn();
  });
  stageShot(params.get('shot'));
}

// Screenshot staging: ?shot=cover|combat|map|reward — real game states, seeded.
function stageShot(shot) {
  if (!shot) return;
  const seed = +(params.get('seed') || 7);
  if (shot === 'cover') return; // title screen as-is
  newRun(seed);
  if (shot === 'map') {
    G.row = 2; G.nodeId = '2-1'; G.visited = new Set(['0-1', '1-0', '2-1']);
    G.deck.push({id: 'cleave', up: false}, {id: 'stormheart', up: true}, {id: 'oilflask', up: false});
    G.relics = [RELICS[0], RELICS[4]]; G.hp = 58; G.gold = 164;
    showMap();
  } else if (shot === 'combat') {
    G.row = 4; G.hp = 54; G.gold = 187;
    G.deck.push({id: 'cleave', up: true}, {id: 'stormheart', up: false}, {id: 'kraken', up: false},
                {id: 'coralwall', up: false}, {id: 'oilflask', up: true});
    G.relics = [RELICS[0], RELICS[2], RELICS[5]];
    startCombat(['siren', 'angler'], false);
    C.heroBlock = 9; C.heroStr = 2; C.energy = 2;
    C.hand = [{id: 'kraken', up: false}, {id: 'cleave', up: true}, {id: 'coralwall', up: false},
              {id: 'oilflask', up: true}, {id: 'harpoon', up: false}];
    C.enemies[0].vuln = 2; C.enemies[0].burn = 3; C.enemies[0].hp -= 14;
    C.enemies[1].intent = {kind: 'charge'};
    $('#banner').classList.add('hidden');
    log('The Siren is vulnerable and burning. The Angler is charging — finish it or brace!');
    renderCombat();
  } else if (shot === 'reward') {
    G.row = 5; G.hp = 61; G.gold = 142;
    G.deck.push({id: 'cleave', up: false}, {id: 'twinhooks', up: true});
    G.relics = [RELICS[3], RELICS[6]];
    showReward(true);
  }
}
init();
