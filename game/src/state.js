// Game state and rules: a fishing day, the cast, the bite, the fight, the
// catch log, the shop and the journal. Rendering lives in render.js/art.js.
import { BAITS, DAY_SECONDS, QUESTS, RARITY, REELS, RODS, SPECIES, WATERS, dayQuota, speciesById } from "./data.js";
import { clamp, lerp, makeRng } from "./rng.js";
import { sfx, setMuted } from "./sounds.js";

const SAVE_KEY = "lantern-tide-save-v1";

export function createGame(params) {
  const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
  const rng = makeRng(seed);
  const shot = params.get("shot");

  const game = {
    seed, rng, shot,
    screen: "title",           // title | play
    phase: "idle",             // idle charging flying waiting bite reeling caught dayend
    tab: "log",                // log shop journal help
    t: 0,
    day: 1,
    timeLeft: DAY_SECONDS,
    coins: 60,
    waterIdx: 0,
    unlocked: [true, false, false],
    rodIdx: 0,
    reelIdx: 0,
    baitCounts: { crumb: 12, worm: 4, shrimp: 0, glow: 0 },
    baitId: "worm",
    inventory: [],             // unsold fish: {speciesId, kg, value}
    today: [],                 // every fish landed today, sold or not
    collection: {},            // speciesId -> {count, bestKg}
    quests: [],
    muted: false,
    message: "",
    messageUntil: 0,
    banner: null,              // {title, sub, until}
    // Cast / fight state
    power: 0, powerDir: 1,
    bobber: null,              // {x, y, fromX, fromY, toX, toY, flyT}
    depthZone: 0,
    biteTimer: 0, nibbleTimer: 0, biteWindow: 0,
    hooked: null,              // {species, kg, value, distance, tension, surge, surgeTimer, jumpT, strain, slack}
    lastCatch: null,
    shadows: [],
    particles: [],
    rings: [],
    dirty: true,               // sidebar/HUD need a rebuild
    stats: { casts: 0, hookedCount: 0, escaped: 0, snapped: 0, bestKg: 0 },
    daySummary: null,
  };

  if (!shot && !params.get("seed")) loadSave(game);
  pickQuests(game);
  seedShadows(game);
  return game;
}

function loadSave(game) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    Object.assign(game, {
      day: s.day ?? 1, coins: s.coins ?? 60, waterIdx: s.waterIdx ?? 0,
      unlocked: s.unlocked ?? game.unlocked, rodIdx: s.rodIdx ?? 0, reelIdx: s.reelIdx ?? 0,
      baitCounts: { ...game.baitCounts, ...s.baitCounts }, baitId: s.baitId ?? "worm",
      inventory: s.inventory ?? [], collection: s.collection ?? {}, stats: { ...game.stats, ...s.stats },
    });
  } catch { /* a fresh start is fine */ }
}

export function saveGame(game) {
  if (game.shot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: game.day, coins: game.coins, waterIdx: game.waterIdx, unlocked: game.unlocked,
      rodIdx: game.rodIdx, reelIdx: game.reelIdx, baitCounts: game.baitCounts, baitId: game.baitId,
      inventory: game.inventory, collection: game.collection, stats: game.stats,
    }));
  } catch { /* storage may be unavailable; the day still plays */ }
}

export function water(game) { return WATERS[game.waterIdx]; }
export function rod(game) { return RODS[game.rodIdx]; }
export function reel(game) { return REELS[game.reelIdx]; }
export function bait(game) { return BAITS.find((b) => b.id === game.baitId); }
export function quota(game) { return dayQuota(game.day); }
export function todayValue(game) { return game.today.reduce((s, f) => s + f.value, 0); }
export function inventoryValue(game) { return game.inventory.reduce((s, f) => s + f.value, 0); }
export function dayT(game) { return clamp(1 - game.timeLeft / DAY_SECONDS, 0, 1); }

export function pickQuests(game) {
  const pool = [...QUESTS];
  game.quests = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(game.rng.next() * pool.length);
    game.quests.push({ ...pool.splice(idx, 1)[0], done: false });
  }
}

export function questProgress(game, quest) {
  switch (quest.metric) {
    case "count": return game.today.length;
    case "rare": return game.today.filter((f) => speciesById(f.speciesId).rarity >= 2).length;
    case "heavy": return game.today.filter((f) => f.kg > 4).length;
    case "value": return todayValue(game);
    default: return 0;
  }
}

function checkQuests(game) {
  for (const quest of game.quests) {
    if (!quest.done && questProgress(game, quest) >= quest.goal) {
      quest.done = true;
      game.coins += quest.bonus;
      showBanner(game, "Quest complete!", `${quest.text} — +${quest.bonus} coins`);
      sfx.quest();
    }
  }
}

export function showBanner(game, title, sub, seconds = 2.6) {
  game.banner = { title, sub, until: game.t + seconds };
  game.dirty = true;
}

export function say(game, text, seconds = 3.2) {
  game.message = text;
  game.messageUntil = game.t + seconds;
  game.dirty = true;
}

function seedShadows(game) {
  game.shadows = [];
  for (let i = 0; i < 7; i++) spawnShadow(game, true);
}

function spawnShadow(game, anywhere = false) {
  const species = game.rng.pick(SPECIES.filter((s) => s.waters.includes(water(game).id)));
  const dir = game.rng.chance(0.5) ? 1 : -1;
  game.shadows.push({
    species,
    x: anywhere ? game.rng.range(280, 840) : (dir > 0 ? 240 : 880),
    y: 400 + species.depth * 118 + game.rng.range(-34, 44),
    dir,
    speed: game.rng.range(14, 34),
    len: game.rng.range(44, 92),
    phase: game.rng.range(0, 9),
    curious: 0,
  });
}

export function startDay(game) {
  game.screen = "play";
  game.phase = "idle";
  game.timeLeft = DAY_SECONDS;
  game.today = [];
  game.bobber = null;
  game.hooked = null;
  game.lastCatch = null;
  game.daySummary = null;
  pickQuests(game);
  seedShadows(game);
  say(game, `Day ${game.day} at ${water(game).name}. Land ${quota(game)} coins of fish before lantern-light.`);
  game.dirty = true;
  saveGame(game);
}

// --- The cast ---------------------------------------------------------------

export function beginCharge(game) {
  if (game.screen !== "play" || game.phase !== "idle") return false;
  if ((game.baitCounts[game.baitId] ?? 0) <= 0) {
    say(game, `Out of ${bait(game).name}! Buy more in the Shop (S), or press B for another bait.`);
    sfx.denied();
    return false;
  }
  game.phase = "charging";
  game.power = 0;
  game.powerDir = 1;
  game.dirty = true;
  return true;
}

export function releaseCast(game) {
  if (game.phase !== "charging") return;
  game.baitCounts[game.baitId] -= 1;
  game.stats.casts += 1;
  const reach = rod(game).cast;
  const dist = clamp(0.18 + game.power * 0.82, 0, 1) * reach;
  const toX = lerp(300, 838, dist);
  game.depthZone = dist < 0.38 ? 0 : dist < 0.68 ? 1 : 2;
  game.bobber = { x: 262, y: 300, fromX: 262, fromY: 300, toX, toY: 356 + game.depthZone * 26, flyT: 0 };
  game.phase = "flying";
  sfx.cast();
  game.dirty = true;
}

function landBobber(game) {
  game.phase = "waiting";
  const speed = bait(game).biteSpeed;
  game.biteTimer = game.rng.range(3.0, 8.0) / speed;
  game.nibbleTimer = game.rng.range(0.8, 1.8);
  splash(game, game.bobber.x, game.bobber.y, 10);
  game.rings.push({ x: game.bobber.x, y: game.bobber.y + 4, age: 0 });
  sfx.splash(false);
  // The nearest shadow gets curious.
  let best = null, bestD = 1e9;
  for (const s of game.shadows) {
    const d = Math.abs(s.x - game.bobber.x);
    if (d < bestD) { bestD = d; best = s; }
  }
  if (best) best.curious = 1;
  say(game, ["Shallow water — small, quick fish.", "Mid-water — a good mix down there.", "Deep water — heavy things move slowly."][game.depthZone]);
  game.dirty = true;
}

export function reelInEmpty(game) {
  if (game.phase !== "waiting") return;
  game.phase = "idle";
  game.bobber = null;
  say(game, "Reeled in. Cast again when you're ready.");
  game.dirty = true;
}

// --- Hooking and the fight ----------------------------------------------------

function rollFish(game) {
  const w = water(game);
  const entries = SPECIES
    .filter((s) => s.waters.includes(w.id))
    .map((s) => {
      let weight = RARITY[s.rarity].weight;
      weight *= Math.pow(bait(game).rarityBoost * w.rarityBoost, s.rarity * 0.62);
      weight *= w.depthBias[s.depth];
      weight *= s.depth === game.depthZone ? 2.6 : s.depth === 1 ? 1 : 0.45;
      return { species: s, w: weight };
    });
  const species = game.rng.weighted(entries).species;
  const kg = Math.round((species.minKg + (species.maxKg - species.minKg) * Math.pow(game.rng.bell(), 1.35)) * 10) / 10;
  const value = Math.max(2, Math.round(kg * species.coinsPerKg * (1 + species.rarity * 0.18)));
  return { species, kg, value };
}

export function strike(game) {
  if (game.phase === "bite") {
    const fish = game.pendingFish ?? rollFish(game);
    game.pendingFish = null;
    game.hooked = {
      ...fish,
      distance: clamp((game.bobber.x - 240) / 560, 0.35, 1),
      tension: 0.42,
      surge: 0, surgeTimer: game.rng.range(1.1, 2),
      jumpT: -1, strain: 0, slack: 0, x: game.bobber.x, y: game.bobber.y + 46,
      reeling: false,
    };
    game.phase = "reeling";
    game.stats.hookedCount += 1;
    splash(game, game.bobber.x, game.bobber.y, 22);
    game.rings.push({ x: game.bobber.x, y: game.bobber.y + 4, age: 0 });
    sfx.hook();
    sfx.splash(true);
    say(game, "Hooked! Hold to reel — ease off when it surges or the line will snap.");
    game.dirty = true;
    return true;
  }
  if (game.phase === "waiting") {
    // Struck too early: the fish spooks and the bait is gone.
    game.phase = "idle";
    game.bobber = null;
    say(game, "Too soon! You yanked the bait clean away.");
    sfx.escape();
    game.dirty = true;
    return true;
  }
  return false;
}

export function setReeling(game, on) {
  if (game.hooked) game.hooked.reeling = on;
}

function updateFight(game, dt) {
  const h = game.hooked;
  const fight = h.species.fight * (0.7 + Math.min(1.6, h.kg / 8));
  // Surge cycle: calm, telegraph (shiver), surge.
  h.surgeTimer -= dt;
  if (h.surgeTimer <= 0) {
    if (h.surge === 0) { h.surge = 1; h.surgeTimer = 0.55; }        // telegraph
    else if (h.surge === 1) { h.surge = 2; h.surgeTimer = game.rng.range(0.7, 1.25); sfx.splash(false); }
    else { h.surge = 0; h.surgeTimer = game.rng.range(1.2, 2.6) / (0.6 + fight * 0.5); }
  }
  const pull = h.surge === 2 ? fight * 0.85 : h.surge === 1 ? fight * 0.3 : fight * 0.16;
  if (h.reeling) {
    h.tension += (0.55 + pull) * dt / reel(game).tensionGrace;
    const sweet = h.tension > 0.3 && h.tension < 0.8 ? 1.35 : 0.8;
    h.distance -= dt * 0.052 * reel(game).reelPower * sweet / (0.55 + fight * 0.55);
    if (game.rng.chance(dt * 14)) sfx.reelTick();
  } else {
    h.tension -= dt * (0.85 - pull * 0.55);
    h.distance += dt * (h.surge === 2 ? 0.028 * fight : 0.004);
  }
  h.tension = clamp(h.tension, 0, 1.15);
  // Danger accumulates at both ends of the tension bar.
  h.strain = h.tension > 0.92 ? h.strain + dt * (h.tension - 0.85) * 2.4 : Math.max(0, h.strain - dt * 0.7);
  h.slack = h.tension < 0.07 ? h.slack + dt * 0.55 : Math.max(0, h.slack - dt * 0.8);
  if (h.tension > 0.9 && game.rng.chance(dt * 3)) sfx.strain();
  // Fish position: drawn toward the pier, darting sideways, leaping now and then.
  const targetX = lerp(268, 820, clamp(h.distance, 0, 1));
  h.x = lerp(h.x, targetX + Math.sin(game.t * 2.1) * 26, dt * 2.4);
  const surfaceY = 356 + game.depthZone * 22;
  if (h.jumpT < 0 && h.surge === 2 && game.rng.chance(dt * 0.9)) {
    h.jumpT = 0;
    splash(game, h.x, surfaceY, 16);
  }
  if (h.jumpT >= 0) {
    h.jumpT += dt * 1.5;
    h.y = surfaceY - Math.sin(Math.min(1, h.jumpT) * Math.PI) * 92;
    if (h.jumpT >= 1) { h.jumpT = -1; splash(game, h.x, surfaceY, 18); sfx.splash(true); }
  } else {
    h.y = lerp(h.y, surfaceY + 42 + Math.sin(game.t * 3) * 8, dt * 3);
  }
  if (game.rng.chance(dt * (h.surge === 2 ? 9 : 2.5))) {
    splash(game, h.x + game.rng.range(-24, 24), surfaceY, 3);
  }
  if (h.strain >= 1) return loseFish(game, "snap");
  if (h.slack >= 1) return loseFish(game, "slack");
  if (h.distance <= 0.02) return landFish(game);
}

function loseFish(game, how) {
  const name = game.hooked.species.name;
  game.hooked = null;
  game.bobber = null;
  game.phase = "idle";
  if (how === "snap") {
    game.stats.snapped += 1;
    say(game, `The line snapped! That ${name} keeps your bait as a trophy.`);
    sfx.snap();
  } else {
    game.stats.escaped += 1;
    say(game, `Too much slack — the ${name} shook the hook and slipped away.`);
    sfx.escape();
  }
  game.dirty = true;
  saveGame(game);
}

function landFish(game) {
  const h = game.hooked;
  const record = { speciesId: h.species.id, kg: h.kg, value: h.value };
  game.inventory.push(record);
  game.today.push(record);
  const entry = game.collection[h.species.id] ?? { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, h.kg);
  game.collection[h.species.id] = entry;
  game.stats.bestKg = Math.max(game.stats.bestKg, h.kg);
  game.lastCatch = { ...record, isNew: entry.count === 1, isBest: h.kg >= entry.bestKg && entry.count > 1 };
  game.hooked = null;
  game.bobber = null;
  game.phase = "caught";
  splash(game, 252, 392, 26);
  sfx.caught(h.species.rarity);
  checkQuests(game);
  game.dirty = true;
  saveGame(game);
}

export function dismissCatch(game) {
  if (game.phase !== "caught") return;
  game.phase = "idle";
  game.lastCatch = null;
  if (game.timeLeft <= 0) endDay(game);
  game.dirty = true;
}

// --- Shop ---------------------------------------------------------------------

export function sellAll(game) {
  if (!game.inventory.length) { say(game, "Nothing to sell — the bucket is empty."); sfx.denied(); return; }
  const total = inventoryValue(game);
  const count = game.inventory.length;
  game.coins += total;
  game.inventory = [];
  say(game, `Sold ${count} fish for ${total} coins. The market lady nods, impressed.`);
  sfx.coin();
  game.dirty = true;
  saveGame(game);
}

export function buyUpgrade(game, kind) {
  const list = kind === "rod" ? RODS : REELS;
  const idx = kind === "rod" ? game.rodIdx : game.reelIdx;
  const next = list[idx + 1];
  if (!next) { say(game, "Already the finest tackle on the pier."); return; }
  if (game.coins < next.price) { say(game, `${next.name} costs ${next.price} coins — sell some fish first.`); sfx.denied(); return; }
  game.coins -= next.price;
  if (kind === "rod") game.rodIdx += 1; else game.reelIdx += 1;
  say(game, `${next.name} is yours. ${next.blurb}`);
  sfx.buy();
  game.dirty = true;
  saveGame(game);
}

export function buyBait(game, baitId, packs = 1) {
  const item = BAITS.find((b) => b.id === baitId);
  const cost = item.price * 5 * packs;
  if (game.coins < cost) { say(game, `Five ${item.name} cost ${cost} coins.`); sfx.denied(); return; }
  game.coins -= cost;
  game.baitCounts[baitId] = (game.baitCounts[baitId] ?? 0) + 5 * packs;
  game.baitId = baitId;
  say(game, `Bought ${5 * packs} × ${item.name}. Now using it.`);
  sfx.buy();
  game.dirty = true;
  saveGame(game);
}

export function travelTo(game, idx) {
  const target = WATERS[idx];
  if (!game.unlocked[idx]) {
    if (game.coins < target.unlockCoins) {
      say(game, `${target.name} needs a boat licence: ${target.unlockCoins} coins.`);
      sfx.denied();
      return;
    }
    game.coins -= target.unlockCoins;
    game.unlocked[idx] = true;
    showBanner(game, "New water unlocked!", target.name);
    sfx.quest();
  }
  game.waterIdx = idx;
  game.phase = "idle";
  game.bobber = null;
  game.hooked = null;
  seedShadows(game);
  say(game, `${target.name}. ${target.blurb}`);
  game.dirty = true;
  saveGame(game);
}

export function cycleBait(game) {
  const owned = BAITS.filter((b) => (game.baitCounts[b.id] ?? 0) > 0);
  if (!owned.length) { say(game, "No bait at all! The Shop (S) sells more."); sfx.denied(); return; }
  const at = owned.findIndex((b) => b.id === game.baitId);
  const next = owned[(at + 1) % owned.length];
  game.baitId = next.id;
  say(game, `Bait: ${next.name} ×${game.baitCounts[next.id]}. ${next.blurb}`);
  sfx.click();
  game.dirty = true;
}

// --- Day flow -------------------------------------------------------------------

function endDay(game) {
  const value = todayValue(game);
  const met = value >= quota(game);
  const bonus = met ? Math.round(quota(game) * 0.35) : 0;
  if (bonus) game.coins += bonus;
  const best = [...game.today].sort((a, b) => b.value - a.value)[0] ?? null;
  game.daySummary = {
    day: game.day, count: game.today.length, value, quota: quota(game), met, bonus, best,
    questsDone: game.quests.filter((q) => q.done).length,
  };
  game.phase = "dayend";
  game.bobber = null;
  game.hooked = null;
  sfx.dayEnd();
  game.dirty = true;
  saveGame(game);
}

export function nextDay(game) {
  game.day += 1;
  // A kind harbour: never start a day with literally nothing to cast.
  if (BAITS.every((b) => (game.baitCounts[b.id] ?? 0) <= 0)) game.baitCounts.crumb = 8;
  startDay(game);
}

export function toggleMute(game) {
  game.muted = !game.muted;
  setMuted(game.muted);
  say(game, game.muted ? "Sound off." : "Sound on.");
  game.dirty = true;
}

// --- Particles and ambient life ---------------------------------------------------

export function splash(game, x, y, count) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + game.rng.range(-8, 8), y,
      vx: game.rng.range(-70, 70), vy: game.rng.range(-190, -60),
      size: game.rng.range(1.6, 3.6), life: 0, maxLife: game.rng.range(0.4, 0.85),
      color: game.rng.chance(0.3) ? "#ffffff" : "#cfeaf2",
    });
  }
}

function updateAmbient(game, dt) {
  for (const s of game.shadows) {
    let vx = s.dir * s.speed;
    if (s.curious > 0 && game.bobber && (game.phase === "waiting" || game.phase === "bite")) {
      const dx = game.bobber.x - s.x;
      vx = clamp(dx * 0.55, -52, 52);
      s.dir = dx >= 0 ? 1 : -1;
      s.y = lerp(s.y, game.bobber.y + 52, dt * 0.7);
    }
    s.x += vx * dt;
    s.y += Math.sin(game.t * 1.3 + s.phase) * 6 * dt;
    if (s.x < 210 || s.x > 905) { s.dir *= -1; s.x = clamp(s.x, 215, 900); s.curious = 0; }
  }
  game.particles = game.particles.filter((p) => {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    return p.life < p.maxLife;
  });
  game.rings = game.rings.filter((r) => (r.age += dt) < 1.1);
}

// --- Main tick ----------------------------------------------------------------------

export function tick(game, dt) {
  game.t += dt;
  updateAmbient(game, dt);
  if (game.screen !== "play") return;
  const paused = game.tab !== "log" || game.phase === "caught" || game.phase === "dayend";
  if (!paused) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0 && game.phase !== "reeling" && game.phase !== "caught") {
      game.timeLeft = 0;
      endDay(game);
      return;
    }
    if (game.timeLeft < 0) game.timeLeft = 0;
  }
  switch (game.phase) {
    case "charging":
      game.power += game.powerDir * dt * 0.85;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      break;
    case "flying": {
      const b = game.bobber;
      b.flyT += dt * 1.55;
      const t = clamp(b.flyT, 0, 1);
      b.x = lerp(b.fromX, b.toX, t);
      b.y = lerp(b.fromY, b.toY, t) - Math.sin(t * Math.PI) * 150;
      if (b.flyT >= 1) { b.x = b.toX; b.y = b.toY; landBobber(game); }
      break;
    }
    case "waiting":
      game.biteTimer -= dt;
      game.nibbleTimer -= dt;
      if (game.nibbleTimer <= 0 && game.biteTimer > 0.7) {
        game.nibbleTimer = game.rng.range(0.9, 2.2);
        game.rings.push({ x: game.bobber.x, y: game.bobber.y + 4, age: 0.35 });
        sfx.nibble();
        say(game, game.rng.pick(["…a nibble. Wait for the real bite.", "Something is inspecting your bait…", "The bobber trembles. Patience…"]), 1.8);
      }
      if (game.biteTimer <= 0) {
        game.phase = "bite";
        const fish = rollFish(game);
        game.biteWindow = clamp(1.05 - fish.species.rarity * 0.1, 0.62, 1.05);
        game.pendingFish = fish;
        splash(game, game.bobber.x, game.bobber.y, 14);
        sfx.bite();
        say(game, "BITE! Strike now — Space or click!", 1.2);
        game.dirty = true;
      }
      break;
    case "bite":
      game.biteWindow -= dt;
      if (game.biteWindow <= 0) {
        game.phase = "idle";
        game.bobber = null;
        game.pendingFish = null;
        say(game, "It spat the bait and vanished. A heartbeat faster next time.");
        sfx.escape();
        game.dirty = true;
      }
      break;
    case "reeling":
      updateFight(game, dt);
      break;
    default:
      break;
  }
  if (game.banner && game.t > game.banner.until) { game.banner = null; game.dirty = true; }
}

