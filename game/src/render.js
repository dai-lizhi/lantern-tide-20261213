// Rendering: the canvas scene (sky, sea, pier, angler, line, fish) plus the
// DOM sidebar — today's log, the shop, the journal — and HUD/overlays.
import { BAITS, RARITY, REELS, RODS, SPECIES, WATERS, speciesById } from "./data.js";
import { VIEW, drawAngler, drawBobber, drawFish, drawKelpAndRocks, drawLine, drawParticles, drawPier, drawSea, drawSky, drawSplashRing, rodTip } from "./art.js";
import { bait, dayT, inventoryValue, questProgress, quota, reel, rod, todayValue, water } from "./state.js";
import { clamp } from "./rng.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const coins = (n) => `${n} ◉`;

export function fishIcon(species, size = 44) {
  return `<svg class="fish-icon" width="${size}" height="${Math.round(size * 0.52)}" viewBox="0 0 100 52" aria-hidden="true">
    <path d="M14 26 L2 10 Q10 26 2 42 Z" fill="${species.fin}"/>
    <path d="M96 26 Q70 4 38 8 Q14 12 12 26 Q14 40 38 44 Q70 48 96 26 Z" fill="${species.body}"/>
    <path d="M96 26 Q70 40 38 44 Q70 48 96 26 Z" fill="${species.belly}" opacity="0.85"/>
    ${species.pattern === "patches" ? `<ellipse cx="58" cy="18" rx="13" ry="8" fill="${species.fin}"/><ellipse cx="34" cy="34" rx="10" ry="6" fill="${species.fin}"/>` : ""}
    ${species.pattern === "stripes" ? `<path d="M62 8 Q58 26 62 44" stroke="${species.fin}" stroke-width="5" fill="none"/><path d="M46 9 Q42 26 46 43" stroke="${species.fin}" stroke-width="5" fill="none"/>` : ""}
    ${species.pattern === "spots" || species.pattern === "glow" ? `<circle cx="58" cy="18" r="3.4" fill="${species.fin}"/><circle cx="44" cy="30" r="3" fill="${species.fin}"/><circle cx="68" cy="32" r="2.6" fill="${species.fin}"/>` : ""}
    <circle cx="80" cy="21" r="4" fill="#fff"/><circle cx="81.5" cy="21" r="2.2" fill="#1c2733"/>
  </svg>`;
}

function clockLabel(game) {
  const t = dayT(game);
  const hour = 6 + t * 13; // 06:00 dawn to 19:00 lantern-light
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function drawScene(ctx, game) {
  const w = water(game);
  const t = game.t;
  drawSky(ctx, w, t, dayT(game));
  drawSea(ctx, w, t, dayT(game));
  // Underwater shadows first, so the pier and line sit above them.
  for (const s of game.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(t * 1.6 + s.phase) * 4);
    ctx.rotate(Math.sin(t * 1.2 + s.phase) * 0.06);
    drawFish(ctx, s.species, s.len, t + s.phase, { shadow: true, flip: s.dir < 0 });
    ctx.restore();
  }
  drawKelpAndRocks(ctx, w, t);
  for (const ring of game.rings) drawSplashRing(ctx, ring.x, ring.y, ring.age);
  drawPier(ctx, t);
  const pose = game.phase === "charging" ? "charging" : game.phase === "reeling" ? "reeling" : "idle";
  const bend = game.hooked ? clamp(game.hooked.tension, 0, 1) : game.phase === "charging" ? game.power * 0.4 : 0;
  const tip = drawAngler(ctx, t, pose, bend);
  // Line and bobber / hooked fish.
  if (game.bobber && ["flying", "waiting", "bite"].includes(game.phase)) {
    const b = game.bobber;
    const slack = game.phase === "flying" ? 26 : 54;
    drawLine(ctx, tip, { x: b.x, y: b.y - 8 }, slack, 0);
    if (game.phase !== "flying") drawBobber(ctx, b.x, b.y, t, game.phase === "bite");
    else {
      ctx.fillStyle = "#d94f3d";
      ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (game.phase === "bite") {
      ctx.fillStyle = "#ffd166";
      ctx.strokeStyle = "rgba(120,60,10,0.9)";
      ctx.lineWidth = 5;
      ctx.font = "900 54px Georgia, serif";
      ctx.textAlign = "center";
      const pop = 1 + Math.sin(t * 18) * 0.08;
      ctx.save();
      ctx.translate(b.x, b.y - 58);
      ctx.scale(pop, pop);
      ctx.strokeText("!", 0, 0);
      ctx.fillText("!", 0, 0);
      ctx.restore();
    }
  }
  if (game.hooked) {
    const h = game.hooked;
    const mouth = { x: h.x - 34, y: h.y - 6 };
    drawLine(ctx, tip, mouth, clamp(46 - h.tension * 44, 2, 46), h.tension);
    ctx.save();
    ctx.translate(h.x, h.y);
    const leap = h.jumpT >= 0 ? Math.cos(Math.min(1, h.jumpT) * Math.PI) * -0.7 : Math.sin(t * 5) * 0.12;
    ctx.rotate(leap);
    const len = clamp(74 + h.kg * 7, 78, 196);
    drawFish(ctx, h.species, len, t * 1.6, { flip: true, mouthOpen: 1 });
    ctx.restore();
    // Surge telegraph: the fish shivers and a warning ring tightens.
    if (h.surge === 1) {
      ctx.strokeStyle = "rgba(255,209,102,0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(h.x, 362 + game.depthZone * 22, 44 + Math.sin(t * 20) * 5, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (game.phase === "caught" && game.lastCatch) {
    // The landed fish flops proudly on the pier beside the bucket.
    const species = speciesById(game.lastCatch.speciesId);
    ctx.save();
    ctx.translate(196, VIEW.pierY - 34 + Math.abs(Math.sin(t * 7)) * -7);
    ctx.rotate(Math.sin(t * 7) * 0.16 - 0.1);
    drawFish(ctx, species, clamp(84 + game.lastCatch.kg * 8, 88, 190), t * 1.8, { mouthOpen: 0.7 });
    ctx.restore();
  }
  drawParticles(ctx, game.particles);
  // Gentle vignette to seat the scene.
  const v = ctx.createRadialGradient(440, 380, 320, 440, 400, 760);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(6,18,34,0.34)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function phasePrompt(game) {
  switch (game.phase) {
    case "idle": return `Hold <b>Space</b> or press-and-hold the water to charge a cast · <b>B</b> bait · <b>S</b> shop · <b>J</b> journal`;
    case "charging": return `Release to cast — farther is deeper, deeper is richer…`;
    case "flying": return `Away she goes…`;
    case "waiting": return `Watch the bobber. Strike only on the <b>!</b> · <b>R</b> reel in empty`;
    case "bite": return `<b class="bite-text">BITE! Strike — Space or click!</b>`;
    case "reeling": return game.hooked?.surge === 2
      ? `<b class="bite-text">It surges — ease off or the line snaps!</b>`
      : `Hold to reel, keep tension in the <span class="sweet">green</span>. Release during a surge.`;
    case "caught": return `Press <b>Enter</b> to keep fishing`;
    case "dayend": return `The lanterns are lit. Press <b>Enter</b> for tomorrow`;
    default: return "";
  }
}

export function renderHud(el, game) {
  const value = todayValue(game);
  const q = quota(game);
  el.innerHTML = `
    <div class="hud-card">
      <div class="hud-day">Day ${game.day} · ${clockLabel(game)}</div>
      <div class="hud-water">${esc(water(game).name)}</div>
      <div class="day-bar"><span style="width:${Math.round(dayT(game) * 100)}%"></span></div>
    </div>
    <div class="hud-card hud-stats">
      <span title="Coins">◉ <b>${game.coins}</b></span>
      <span title="Fish landed today">🐟 <b>${game.today.length}</b> caught</span>
      <span title="Value of today's catch">Today <b>${value}</b> / ${q} ◉</span>
      <span title="Unsold fish in the bucket">Bucket <b>${game.inventory.length}</b> (${inventoryValue(game)} ◉)</span>
    </div>`;
}

export function renderControls(el, game) {
  let meter = "";
  if (game.phase === "charging") {
    meter = `<div class="meter power"><span style="width:${Math.round(game.power * 100)}%"></span><em>cast power</em></div>`;
  } else if (game.phase === "reeling" && game.hooked) {
    const h = game.hooked;
    const danger = h.tension > 0.88 || h.tension < 0.1;
    meter = `<div class="fight-meters">
      <div class="meter tension ${danger ? "danger" : ""}">
        <i class="sweet-zone"></i><span style="width:${Math.round(clamp(h.tension, 0, 1) * 100)}%"></span>
        <em>line tension ${h.surge === 2 ? "— SURGE!" : h.surge === 1 ? "— it gathers…" : ""}</em>
      </div>
      <div class="meter distance"><span style="width:${Math.round((1 - clamp(h.distance, 0, 1)) * 100)}%"></span><em>${esc(h.species.name)} · ${h.kg.toFixed(1)} kg · ${h.value} ◉</em></div>
    </div>`;
  }
  const msg = game.message && game.t < game.messageUntil ? `<div class="message">${esc(game.message)}</div>` : "";
  el.innerHTML = `${msg}${meter}<div class="prompt">${phasePrompt(game)}</div>
    <div class="control-buttons">
      <button data-action="tab" data-tab="log">Log (L)</button>
      <button data-action="tab" data-tab="shop">Shop (S)</button>
      <button data-action="tab" data-tab="journal">Journal (J)</button>
      <button data-action="bait">Bait: ${esc(bait(game).name)} ×${game.baitCounts[game.baitId] ?? 0} (B)</button>
      <button data-action="mute">${game.muted ? "Sound on" : "Mute"} (M)</button>
    </div>`;
}

function catchRow(fish) {
  const species = speciesById(fish.speciesId);
  const rarity = RARITY[species.rarity];
  return `<li class="catch-row">
    ${fishIcon(species, 46)}
    <span class="catch-name">${esc(species.name)}<small style="color:${rarity.color}">${rarity.name}</small></span>
    <span class="catch-kg">${fish.kg.toFixed(1)} kg</span>
    <span class="catch-value">${fish.value} ◉</span>
  </li>`;
}

function watersHtml(game) {
  return `<div class="waters">${WATERS.map((w, i) => `
    <button class="water-btn ${i === game.waterIdx ? "here" : ""}" data-action="travel" data-idx="${i}">
      <b>${esc(w.name)}</b><small>${i === game.waterIdx ? "you are here" : game.unlocked[i] ? "travel" : `licence ${w.unlockCoins} ◉`}</small>
    </button>`).join("")}</div>`;
}

function logHtml(game) {
  const value = todayValue(game);
  const q = quota(game);
  const rows = [...game.today].reverse().slice(0, 9).map(catchRow).join("");
  const quests = game.quests.map((quest) => {
    const progress = Math.min(questProgress(game, quest), quest.goal);
    return `<li class="quest ${quest.done ? "done" : ""}">
      <span>${quest.done ? "✓" : "○"} ${esc(quest.text)}</span>
      <span>${progress}/${quest.goal} · +${quest.bonus} ◉</span></li>`;
  }).join("");
  return `
    <section class="panel">
      <h2>Today's Log — Day ${game.day}</h2>
      <div class="log-totals">
        <div><b>${game.today.length}</b><small>fish landed</small></div>
        <div><b>${value} ◉</b><small>day's worth</small></div>
        <div><b>${q} ◉</b><small>quota</small></div>
      </div>
      <div class="quota-bar"><span style="width:${Math.min(100, Math.round((value / q) * 100))}%"></span></div>
      <p class="hint">${value >= q ? "Quota met — the harbour bonus is yours at dusk." : `${q - value} ◉ to quota. Sell at the Shop, or keep fishing.`}</p>
      <ul class="catch-list">${rows || `<li class="empty">No fish yet. The water is patient; be patient back.</li>`}</ul>
      ${game.today.length > 9 ? `<p class="hint">…and ${game.today.length - 9} earlier fish.</p>` : ""}
    </section>
    <section class="panel">
      <h3>Harbour quests</h3>
      <ul class="quests">${quests}</ul>
    </section>
    <section class="panel">
      <h3>Waters</h3>
      ${watersHtml(game)}
      <p class="hint">${esc(water(game).blurb)}</p>
      <p class="hint">Tackle: ${esc(rod(game).name)} · ${esc(reel(game).name)} · bait ${esc(bait(game).name)} ×${game.baitCounts[game.baitId] ?? 0}</p>
    </section>`;
}

function shopHtml(game) {
  const nextRod = RODS[game.rodIdx + 1];
  const nextReel = REELS[game.reelIdx + 1];
  const baitRows = BAITS.map((b) => `
    <li class="shop-row">
      <span class="shop-name">${esc(b.name)} <small>×${game.baitCounts[b.id] ?? 0} owned</small><small>${esc(b.blurb)}</small></span>
      <button data-action="buy-bait" data-id="${b.id}" ${game.coins < b.price * 5 ? "disabled" : ""}>5 for ${b.price * 5} ◉</button>
    </li>`).join("");
  return `
    <section class="panel">
      <h2>Harbour Shop</h2>
      <p class="hint">Purse: <b>${game.coins} ◉</b> · Bucket: ${game.inventory.length} fish worth ${inventoryValue(game)} ◉</p>
      <button class="big-btn" data-action="sell" ${game.inventory.length ? "" : "disabled"}>
        Sell all fish — ${inventoryValue(game)} ◉</button>
      <ul class="shop-list">
        <li class="shop-row">
          <span class="shop-name">${nextRod ? esc(nextRod.name) : "Finest rod owned"}<small>${nextRod ? esc(nextRod.blurb) : esc(rod(game).blurb)}</small></span>
          ${nextRod ? `<button data-action="buy-rod" ${game.coins < nextRod.price ? "disabled" : ""}>${nextRod.price} ◉</button>` : "<span>✓</span>"}
        </li>
        <li class="shop-row">
          <span class="shop-name">${nextReel ? esc(nextReel.name) : "Finest reel owned"}<small>${nextReel ? esc(nextReel.blurb) : esc(reel(game).blurb)}</small></span>
          ${nextReel ? `<button data-action="buy-reel" ${game.coins < nextReel.price ? "disabled" : ""}>${nextReel.price} ◉</button>` : "<span>✓</span>"}
        </li>
      </ul>
    </section>
    <section class="panel">
      <h3>Bait</h3>
      <ul class="shop-list">${baitRows}</ul>
      <p class="hint">Richer bait draws rarer fish. One bait per cast, win or lose.</p>
    </section>
    <section class="panel">
      <h3>Waters &amp; licences</h3>
      ${watersHtml(game)}
    </section>`;
}

function journalHtml(game) {
  const found = SPECIES.filter((s) => game.collection[s.id]).length;
  const cards = SPECIES.map((species) => {
    const entry = game.collection[species.id];
    const rarity = RARITY[species.rarity];
    if (!entry) {
      return `<li class="species unknown">${fishIcon({ ...species, body: "#3a4c5c", fin: "#2c3c4a", belly: "#3a4c5c" }, 52)}
        <b>???</b><small style="color:${rarity.color}">${rarity.name}</small>
        <small>${WATERS.filter((w) => species.waters.includes(w.id)).map((w) => w.name).join(" · ")}</small></li>`;
    }
    return `<li class="species">${fishIcon(species, 52)}
      <b>${esc(species.name)}</b><small style="color:${rarity.color}">${rarity.name}</small>
      <small>×${entry.count} · best ${entry.bestKg.toFixed(1)} kg</small></li>`;
  }).join("");
  return `<section class="panel">
    <h2>Fish Journal</h2>
    <p class="hint">${found} of ${SPECIES.length} species landed. Best ever: ${game.stats.bestKg.toFixed(1)} kg ·
      ${game.stats.casts} casts · ${game.stats.escaped + game.stats.snapped} fish got away.</p>
    <ul class="species-grid">${cards}</ul>
  </section>`;
}

function helpHtml() {
  return `<section class="panel">
    <h2>How to fish</h2>
    <ol class="help-list">
      <li><b>Cast</b> — hold Space (or press-and-hold the water) to charge, release to cast. Farther casts land in deeper water, where heavier, rarer fish live.</li>
      <li><b>Wait</b> — nibbles tremble the bobber. Strike only when the <b>!</b> appears: Space or click, fast.</li>
      <li><b>Fight</b> — hold to reel. Keep line tension in the green: too high and the line snaps, too slack and the hook shakes free. When the fish surges (the ring, then the splash), ease off.</li>
      <li><b>Sell &amp; upgrade</b> — the Shop (S) buys your catch and sells rods, reels, bait and boat licences for new waters.</li>
      <li><b>The day</b> — dawn to lantern-light. Meet the coin quota for a harbour bonus; quests pay extra. The clock pauses while you shop or read.</li>
    </ol>
    <p class="hint">Keys: Space cast/strike/reel · B bait · R reel in · L log · S shop · J journal · H help · M mute · Enter confirm.</p>
  </section>`;
}

export function renderSidebar(el, game) {
  const tabs = [["log", "Log"], ["shop", "Shop"], ["journal", "Journal"], ["help", "Help"]];
  const body = game.tab === "shop" ? shopHtml(game)
    : game.tab === "journal" ? journalHtml(game)
    : game.tab === "help" ? helpHtml()
    : logHtml(game);
  el.innerHTML = `
    <header class="side-head">
      <h1>🏮 Lantern Tide</h1>
      <nav>${tabs.map(([id, label]) => `<button data-action="tab" data-tab="${id}" class="${game.tab === id ? "active" : ""}">${label}</button>`).join("")}</nav>
    </header>
    ${body}`;
}

export function renderOverlay(el, game) {
  if (game.screen === "title") {
    el.innerHTML = `<div class="card title-card">
      <div class="title-lantern">🏮</div>
      <h1>Lantern Tide</h1>
      <p class="tagline">One pier, three waters, fourteen kinds of fish — and a quota to meet before the lanterns light.</p>
      <ul class="title-points">
        <li>🎣 Charge a cast, strike on the <b>!</b>, then fight the fish on line tension</li>
        <li>🐟 Log every catch, sell the bucket, upgrade rod, reel and bait</li>
        <li>🌙 Unlock Kelp Cove and Moon Reef, where stranger things glow</li>
      </ul>
      <button class="big-btn" data-action="start">Start Day ${game.day} — ${esc(water(game).name)}</button>
      <p class="hint">Hold Space to cast · strike on the bite · hold to reel, ease off on surges</p>
    </div>`;
    el.hidden = false;
    return;
  }
  if (game.phase === "caught" && game.lastCatch) {
    const species = speciesById(game.lastCatch.speciesId);
    const rarity = RARITY[species.rarity];
    el.innerHTML = `<div class="card catch-card" style="--rarity:${rarity.color}">
      <div class="catch-banner">${game.lastCatch.isNew ? "New species!" : game.lastCatch.isBest ? "Personal best!" : "Landed!"}</div>
      ${fishIcon(species, 170)}
      <h2>${esc(species.name)}</h2>
      <p class="rarity" style="color:${rarity.color}">${rarity.name}</p>
      <div class="catch-facts">
        <span><b>${game.lastCatch.kg.toFixed(1)} kg</b><small>weight</small></span>
        <span><b>${game.lastCatch.value} ◉</b><small>value</small></span>
        <span><b>${game.today.length}</b><small>today</small></span>
        <span><b>${todayValue(game)} ◉</b><small>day's worth</small></span>
      </div>
      <button class="big-btn" data-action="dismiss">Keep fishing (Enter)</button>
      <button data-action="tab" data-tab="shop">To the shop</button>
    </div>`;
    el.hidden = false;
    return;
  }
  if (game.phase === "dayend" && game.daySummary) {
    const s = game.daySummary;
    const best = s.best ? speciesById(s.best.speciesId) : null;
    el.innerHTML = `<div class="card day-card">
      <h2>Day ${s.day} — lantern-light</h2>
      <div class="catch-facts">
        <span><b>${s.count}</b><small>fish landed</small></span>
        <span><b>${s.value} ◉</b><small>day's worth</small></span>
        <span><b>${s.quota} ◉</b><small>quota</small></span>
        <span><b>${s.questsDone}/3</b><small>quests</small></span>
      </div>
      <p>${s.met ? `Quota met! The harbour pays a <b>${s.bonus} ◉</b> bonus.` : `Short of quota by ${s.quota - s.value} ◉. The fish will still be there tomorrow.`}</p>
      ${best ? `<p>Best of the day: ${fishIcon(best, 54)} <b>${esc(best.name)}</b>, ${s.best.kg.toFixed(1)} kg, ${s.best.value} ◉.</p>` : "<p>Not a single fish. Even the gulls looked away.</p>"}
      <p class="hint">Bucket holds ${game.inventory.length} unsold fish (${inventoryValue(game)} ◉). Purse: ${game.coins} ◉.</p>
      <button class="big-btn" data-action="next-day">Sleep, then Day ${s.day + 1} (Enter)</button>
      <button data-action="tab" data-tab="shop">Sell &amp; shop first</button>
    </div>`;
    el.hidden = false;
    return;
  }
  el.innerHTML = "";
  el.hidden = true;
}

export function renderBanner(el, game) {
  if (game.banner && game.t < game.banner.until) {
    el.innerHTML = `<b>${esc(game.banner.title)}</b><span>${esc(game.banner.sub)}</span>`;
    el.hidden = false;
  } else {
    el.hidden = true;
  }
}

export { coins };
