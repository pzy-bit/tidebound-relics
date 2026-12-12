// Tidebound Relics — card pool, bestiary, relics and events.
// Every card is data: game.js interprets `fx` (effects) so new cards are one line.
// fx keys: dmg, hits, block, draw, energy, strength, vuln, weak, burn, heal,
//          all (hits every enemy), exhaust, selfDmg, gold, retainBlock.

export const CARDS = {
  // starter deck
  harpoon:    {name:'Harpoon Jab', cost:1, type:'attack', rarity:'starter', art:'🪝', fx:{dmg:6},
               text:'Deal <b>6</b> damage.'},
  lantern:    {name:'Lantern Guard', cost:1, type:'skill', rarity:'starter', art:'🏮', fx:{block:5},
               text:'Gain <b>5</b> Block.'},
  tidekick:   {name:'Tide Kick', cost:1, type:'attack', rarity:'starter', art:'🌊', fx:{dmg:8},
               text:'Deal <b>8</b> damage.'},
  // commons
  cleave:     {name:'Reef Cleave', cost:1, type:'attack', rarity:'common', art:'🪸', fx:{dmg:7,all:true},
               text:'Deal <b>7</b> damage to <b>ALL</b> enemies.'},
  twinhooks:  {name:'Twin Hooks', cost:1, type:'attack', rarity:'common', art:'⚓', fx:{dmg:4,hits:2},
               text:'Deal <b>4</b> damage <b>twice</b>.'},
  brine:      {name:'Brine Splash', cost:0, type:'attack', rarity:'common', art:'💧', fx:{dmg:3,vuln:1},
               text:'Deal <b>3</b> damage. Apply <b>1 Vulnerable</b>.'},
  barnacle:   {name:'Barnacle Shell', cost:1, type:'skill', rarity:'common', art:'🐚', fx:{block:8},
               text:'Gain <b>8</b> Block.'},
  undertow:   {name:'Undertow', cost:1, type:'skill', rarity:'common', art:'🌀', fx:{weak:2,draw:1},
               text:'Apply <b>2 Weak</b>. Draw <b>1</b> card.'},
  netcast:    {name:'Net Cast', cost:1, type:'skill', rarity:'common', art:'🕸️', fx:{vuln:2},
               text:'Apply <b>2 Vulnerable</b> (takes +50% damage).'},
  oilflask:   {name:'Oil Flask', cost:1, type:'attack', rarity:'common', art:'🔥', fx:{dmg:5,burn:3},
               text:'Deal <b>5</b> damage. Apply <b>3 Burn</b>.'},
  secondwind: {name:'Second Wind', cost:1, type:'skill', rarity:'common', art:'🌬️', fx:{draw:2},
               text:'Draw <b>2</b> cards.'},
  gaff:       {name:'Gaff Hook', cost:2, type:'attack', rarity:'common', art:'🎣', fx:{dmg:13},
               text:'Deal <b>13</b> damage.'},
  // uncommons
  riptide:    {name:'Riptide', cost:2, type:'attack', rarity:'uncommon', art:'🌪️', fx:{dmg:10,all:true,weak:1},
               text:'Deal <b>10</b> to <b>ALL</b>. Apply <b>1 Weak</b> to all.'},
  anchorfall: {name:'Anchorfall', cost:2, type:'attack', rarity:'uncommon', art:'⚓', fx:{dmg:18},
               text:'Deal <b>18</b> damage.'},
  maelstrom:  {name:'Maelstrom', cost:2, type:'attack', rarity:'uncommon', art:'🌀', fx:{dmg:5,hits:3},
               text:'Deal <b>5</b> damage <b>3 times</b>.'},
  coralwall:  {name:'Coral Wall', cost:2, type:'skill', rarity:'uncommon', art:'🪸', fx:{block:14,draw:1},
               text:'Gain <b>14</b> Block. Draw <b>1</b>.'},
  bloodtide:  {name:'Blood Tide', cost:0, type:'skill', rarity:'uncommon', art:'🩸', fx:{energy:2,selfDmg:3,exhaust:true},
               text:'Lose <b>3</b> HP. Gain <b>2</b> Energy. Exhaust.'},
  saltprayer: {name:'Salt Prayer', cost:1, type:'skill', rarity:'uncommon', art:'🧂', fx:{heal:6,exhaust:true},
               text:'Heal <b>6</b> HP. Exhaust.'},
  plunder:    {name:'Plunder', cost:1, type:'attack', rarity:'uncommon', art:'💰', fx:{dmg:9,gold:12},
               text:'Deal <b>9</b> damage. Gain <b>12</b> gold.'},
  // powers
  stormheart: {name:'Stormheart', cost:1, type:'power', rarity:'uncommon', art:'⛈️', fx:{strength:2},
               text:'Gain <b>2 Strength</b> for this combat.'},
  ironhull:   {name:'Iron Hull', cost:2, type:'power', rarity:'rare', art:'🚢', fx:{retainBlock:true},
               text:'Your Block no longer fades at end of turn.'},
  lighthouse: {name:'Second Lighthouse', cost:2, type:'power', rarity:'rare', art:'🗼', fx:{energyPerTurn:1},
               text:'Gain <b>1</b> extra Energy every turn.'},
  // rares
  kraken:     {name:'Kraken Grasp', cost:3, type:'attack', rarity:'rare', art:'🦑', fx:{dmg:9,hits:3,vuln:2},
               text:'Deal <b>9</b> damage <b>3 times</b>. Apply <b>2 Vulnerable</b>.'},
  leviathan:  {name:'Leviathan Song', cost:3, type:'attack', rarity:'rare', art:'🐋', fx:{dmg:24,all:true},
               text:'Deal <b>24</b> damage to <b>ALL</b> enemies.'},
  phoenixoil: {name:'Phoenix Oil', cost:1, type:'skill', rarity:'rare', art:'🦅', fx:{burn:6,all:true,draw:1},
               text:'Apply <b>6 Burn</b> to <b>ALL</b>. Draw <b>1</b>.'},
  kingsransom:{name:"King's Ransom", cost:2, type:'skill', rarity:'rare', art:'👑', fx:{block:10,energy:1,draw:1},
               text:'Gain <b>10</b> Block, <b>1</b> Energy. Draw <b>1</b>.'},
};

export const STARTER_DECK = ['harpoon','harpoon','harpoon','harpoon','tidekick',
  'lantern','lantern','lantern','lantern','brine'];

// Upgraded copy: numbers grow, name gains a +, cost sometimes drops.
export function upgraded(card) {
  const c = structuredClone(card);
  c.name += '+'; c.up = true;
  const f = c.fx;
  if (f.dmg) f.dmg += Math.ceil(f.dmg / 3);
  if (f.block) f.block += 3;
  if (f.burn) f.burn += 2;
  if (f.strength) f.strength += 1;
  if (f.heal) f.heal += 4;
  if (f.draw && !f.dmg) f.draw += 1;
  if (c.cost >= 2 && !f.dmg && !f.block) c.cost -= 1;
  c.text = c.text.replace(/<b>(\d+)<\/b>/g, (m, n) => {
    const v = +n;
    if (f.dmg && v === card.fx.dmg) return `<b>${f.dmg}</b>`;
    if (f.block && v === card.fx.block) return `<b>${f.block}</b>`;
    if (f.burn && v === card.fx.burn) return `<b>${f.burn}</b>`;
    if (f.heal && v === card.fx.heal) return `<b>${f.heal}</b>`;
    return m;
  });
  return c;
}

// Bestiary. moves: weighted intents; kind attack/buff/debuff/block/charge.
// art: [body colour, accent, glyph] drawn as an SVG creature in game.js.
export const ENEMIES = {
  crab:    {name:'Rust Crab', hp:[28,34], art:['#b91c1c','#fca5a5','🦀'],
            moves:[{kind:'attack',dmg:7,w:3},{kind:'block',amt:8,w:1},{kind:'attack',dmg:5,hits:2,w:2}]},
  eel:     {name:'Glass Eel', hp:[24,30], art:['#0e7490','#a5f3fc','🐍'],
            moves:[{kind:'attack',dmg:6,w:3},{kind:'debuff',weak:1,w:1},{kind:'attack',dmg:11,w:1}]},
  barnacle:{name:'Barnacle Brute', hp:[40,48], art:['#57534e','#d6d3d1','🪨'],
            moves:[{kind:'attack',dmg:9,w:2},{kind:'block',amt:12,w:2},{kind:'buff',str:2,w:1}]},
  siren:   {name:'Drowned Siren', hp:[32,38], art:['#7c3aed','#ddd6fe','🧜'],
            moves:[{kind:'attack',dmg:8,w:2},{kind:'debuff',vuln:1,w:2},{kind:'attack',dmg:4,hits:3,w:1}]},
  angler:  {name:'Lantern Angler', hp:[36,44], art:['#164e63','#fde68a','🐟'],
            moves:[{kind:'attack',dmg:10,w:3},{kind:'charge',w:1},{kind:'attack',dmg:16,w:1}]},
  golem:   {name:'Coral Golem', hp:[58,68], art:['#be185d','#fbcfe8','🗿'],
            moves:[{kind:'attack',dmg:12,w:3},{kind:'block',amt:16,w:1},{kind:'buff',str:3,w:1}]},
  wraith:  {name:'Tide Wraith', hp:[44,52], art:['#334155','#e2e8f0','👻'],
            moves:[{kind:'attack',dmg:7,hits:2,w:2},{kind:'debuff',weak:2,w:1},{kind:'attack',dmg:15,w:2}]},
  warden:  {name:'The Lantern Warden', hp:[150,150], art:['#92400e','#fde68a','🏮'], boss:true,
            moves:[{kind:'attack',dmg:13,w:3},{kind:'attack',dmg:7,hits:3,w:2},
                   {kind:'buff',str:2,w:1},{kind:'debuff',vuln:1,weak:1,w:1},
                   {kind:'charge',w:1},{kind:'attack',dmg:26,w:1}]},
};

export const RELICS = [
  {id:'compass', icon:'🧭', name:'Brass Compass', text:'Draw 1 extra card each turn.'},
  {id:'heart',   icon:'🫀', name:'Whale Heart', text:'+14 Max HP, heal 14.'},
  {id:'anchor',  icon:'⚓', name:'Pocket Anchor', text:'Start each combat with 8 Block.'},
  {id:'ember',   icon:'🔥', name:'Ember Charm', text:'Enemies start combat with 3 Burn.'},
  {id:'coin',    icon:'🪙', name:'Doubloon', text:'Gain 25% more gold.'},
  {id:'lens',    icon:'🔭', name:'Storm Lens', text:'Start each combat with 1 Strength.'},
  {id:'flask',   icon:'🧪', name:'Everfull Flask', text:'Heal 3 HP after each battle.'},
  {id:'key',     icon:'🗝️', name:'Tide Key', text:'+1 Energy on the first turn of combat.'},
];

export const EVENTS = [
  {title:'The Sunken Shrine', icon:'⛩️',
   body:'A shrine to a forgotten tide-god glitters below the floodwater. Coins from a hundred drowned pilgrims catch the light.',
   choices:[
     {label:'Pray', detail:'Heal 12 HP.', fx:{heal:12}},
     {label:'Plunder the offering bowl', detail:'Gain 70 gold. The god notices: take 6 damage.', fx:{gold:70,selfDmg:6}},
     {label:'Offer 40 gold', detail:'Gain a random relic.', fx:{gold:-40,relic:true}, needGold:40}]},
  {title:'A Merchant of Memories', icon:'🎭',
   body:'“I buy the moments you would rather forget,” says the masked figure, opening a case of bottled yesterdays.',
   choices:[
     {label:'Sell a memory', detail:'Remove a random card from your deck. Gain 50 gold.', fx:{removeRandom:true,gold:50}},
     {label:'Buy a bottled storm', detail:'Add Kraken Grasp to your deck. Lose 8 HP.', fx:{card:'kraken',selfDmg:8}},
     {label:'Walk away', detail:'Nothing happens.', fx:{}}]},
  {title:'The Breathing Door', icon:'🚪',
   body:'A door of living coral inhales as you approach. Behind it, something enormous shifts in its sleep.',
   choices:[
     {label:'Force it open', detail:'Fight an elite guardian for a relic.', fx:{eliteFight:true}},
     {label:'Listen at the keyhole', detail:'Upgrade a random card.', fx:{upgradeRandom:true}},
     {label:'Leave it sleeping', detail:'Heal 6 HP.', fx:{heal:6}}]},
];
