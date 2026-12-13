// Lantern Tide — entry point: input (keyboard + mouse), the frame loop and
// wiring between the rules in state.js and the rendering in render.js.
import {
  beginCharge, buyBait, buyUpgrade, createGame, cycleBait, dismissCatch, nextDay,
  reelInEmpty, releaseCast, sellAll, setReeling, startDay, strike, tick, toggleMute, travelTo,
} from "./state.js";
import { drawScene, renderBanner, renderControls, renderHud, renderOverlay, renderSidebar } from "./render.js";
import { stageShot } from "./shots.js";
import { sfx } from "./sounds.js";

const params = new URLSearchParams(location.search);
const game = createGame(params);
window.__game = game;

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const hudEl = document.getElementById("hud");
const bannerEl = document.getElementById("banner");
const overlayEl = document.getElementById("overlay");
const controlsEl = document.getElementById("controls");
const sidebarEl = document.getElementById("sidebar");
const statusEl = document.getElementById("status");

if (game.shot) stageShot(game, game.shot);

// --- Actions ------------------------------------------------------------------

function setTab(tab) {
  game.tab = game.tab === tab && tab !== "log" ? "log" : tab;
  game.dirty = true;
  sfx.click();
}

const actions = {
  start: () => { startDay(game); sfx.click(); },
  dismiss: () => dismissCatch(game),
  "next-day": () => { game.tab = "log"; nextDay(game); },
  tab: (el) => setTab(el.dataset.tab),
  sell: () => sellAll(game),
  "buy-rod": () => buyUpgrade(game, "rod"),
  "buy-reel": () => buyUpgrade(game, "reel"),
  "buy-bait": (el) => buyBait(game, el.dataset.id),
  travel: (el) => travelTo(game, Number(el.dataset.idx)),
  bait: () => cycleBait(game),
  mute: () => toggleMute(game),
};

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(el);
});

// --- The one-button fishing verb: press = charge / strike / reel -------------

let pressing = false;

function pressDown() {
  if (pressing) return;
  pressing = true;
  if (game.screen === "title") return;
  if (game.phase === "idle") beginCharge(game);
  else if (game.phase === "bite" || game.phase === "waiting") {
    if (strike(game) && game.phase === "reeling") setReeling(game, true);
  } else if (game.phase === "reeling") setReeling(game, true);
}

function pressUp() {
  pressing = false;
  if (game.phase === "charging") releaseCast(game);
  setReeling(game, false);
}

canvas.addEventListener("pointerdown", (event) => { event.preventDefault(); pressDown(); });
window.addEventListener("pointerup", pressUp);
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

window.addEventListener("keydown", (event) => {
  if (event.repeat) { if (event.code === "Space") event.preventDefault(); return; }
  switch (event.code) {
    case "Space":
      event.preventDefault();
      if (game.screen === "title") { startDay(game); break; }
      if (game.phase === "caught") { dismissCatch(game); break; }
      if (game.phase === "dayend") { game.tab = "log"; nextDay(game); break; }
      pressDown();
      break;
    case "Enter":
      if (game.screen === "title") startDay(game);
      else if (game.phase === "caught") dismissCatch(game);
      else if (game.phase === "dayend") { game.tab = "log"; nextDay(game); }
      break;
    case "KeyB": cycleBait(game); break;
    case "KeyR": reelInEmpty(game); break;
    case "KeyL": setTab("log"); break;
    case "KeyS": setTab("shop"); break;
    case "KeyJ": setTab("journal"); break;
    case "KeyH": setTab("help"); break;
    case "KeyM": toggleMute(game); break;
    case "Digit1": travelTo(game, 0); break;
    case "Digit2": travelTo(game, 1); break;
    case "Digit3": travelTo(game, 2); break;
    case "Escape": setTab("log"); break;
    default: break;
  }
});
window.addEventListener("keyup", (event) => {
  if (event.code === "Space") { event.preventDefault(); pressUp(); }
});

// --- Frame loop -----------------------------------------------------------------

let lastNow = performance.now();
let lastStatus = "";

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (!game.frozen) tick(game, dt);
  drawScene(ctx, game);
  renderHud(hudEl, game);
  const controlSig = [
    game.phase, game.message, game.t < game.messageUntil, game.baitId,
    game.baitCounts[game.baitId], game.muted,
    Math.round(game.power * 40),
    game.hooked ? Math.round(game.hooked.tension * 40) : -1,
    game.hooked ? Math.round(game.hooked.distance * 40) : -1,
    game.hooked?.surge ?? -1,
  ].join("|");
  if (controlSig !== frame.controlSig) {
    frame.controlSig = controlSig;
    renderControls(controlsEl, game);
  }
  renderBanner(bannerEl, game);
  if (game.dirty) {
    renderSidebar(sidebarEl, game);
    renderOverlay(overlayEl, game);
    game.dirty = false;
  }
  const status = `${game.screen} ${game.phase} day ${game.day} caught ${game.today.length}`;
  if (status !== lastStatus) { statusEl.textContent = status; lastStatus = status; }
  if (game.shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
