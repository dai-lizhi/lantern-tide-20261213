// Screenshot staging (?shot=hooked|waiting|caught|shop&seed=7): real game
// states reached through the game's own rules, frozen at a readable moment so
// the screenshots show water, line, a fish on the hook, the counted catch and
// the log/shop worth of the day. Nothing here is reachable in normal play.
import { speciesById } from "./data.js";
import { startDay } from "./state.js";

function stockTheDay(game) {
  game.coins = 486;
  game.day = 3;
  game.timeLeft = 96;
  game.rodIdx = 1;
  game.reelIdx = 1;
  game.baitCounts = { crumb: 6, worm: 9, shrimp: 5, glow: 2 };
  game.baitId = "shrimp";
  game.unlocked = [true, true, false];
  const landed = [
    ["sprat", 0.4, 6], ["perch", 1.2, 22], ["trout", 2.1, 63], ["carp", 3.8, 84],
    ["koi", 1.9, 133], ["mullet", 1.6, 26], ["seabream", 2.4, 82],
  ];
  game.today = landed.map(([speciesId, kg, value]) => ({ speciesId, kg, value }));
  game.inventory = game.today.slice(2).map((f) => ({ ...f }));
  for (const fish of game.today) {
    const entry = game.collection[fish.speciesId] ?? { count: 0, bestKg: 0 };
    entry.count += 2;
    entry.bestKg = Math.max(entry.bestKg, fish.kg);
    game.collection[fish.speciesId] = entry;
  }
  game.collection.pike = { count: 1, bestKg: 4.6 };
  game.collection.moonfish = { count: 1, bestKg: 2.8 };
  game.stats = { casts: 31, hookedCount: 24, escaped: 3, snapped: 2, bestKg: 4.6 };
}

export function stageShot(game, name) {
  startDay(game);
  stockTheDay(game);
  game.t = 12.4;
  if (name === "hooked") {
    // Cover: a paper koi leaping on the line, tension in the green, log full.
    game.waterIdx = 0;
    game.phase = "reeling";
    game.depthZone = 1;
    game.bobber = { x: 560, y: 382 };
    game.hooked = {
      species: speciesById("koi"), kg: 3.1, value: 217,
      distance: 0.46, tension: 0.58, surge: 2, surgeTimer: 0.8,
      jumpT: 0.42, strain: 0, slack: 0, x: 545, y: 300, reeling: true,
    };
    game.message = "It surges — ease off or the line snaps!";
    game.messageUntil = game.t + 99;
    for (let i = 0; i < 26; i++) {
      game.particles.push({
        x: 545 + (i % 9 - 4) * 9, y: 386 - (i % 5) * 13,
        vx: 0, vy: 0, size: 2 + (i % 3), life: 0.1, maxLife: 9,
        color: i % 3 ? "#cfeaf2" : "#ffffff",
      });
    }
    game.rings.push({ x: 545, y: 388, age: 0.25 });
  } else if (name === "waiting") {
    game.waterIdx = 1;
    game.phase = "waiting";
    game.depthZone = 2;
    game.bobber = { x: 648, y: 408 };
    game.biteTimer = 99;
    game.nibbleTimer = 99;
    game.message = "Deep water — heavy things move slowly.";
    game.messageUntil = game.t + 99;
    game.rings.push({ x: 648, y: 412, age: 0.4 });
    const curious = game.shadows[0];
    if (curious) { curious.x = 596; curious.y = 472; curious.curious = 1; curious.dir = 1; }
  } else if (name === "caught") {
    game.waterIdx = 0;
    game.phase = "caught";
    game.lastCatch = { speciesId: "koi", kg: 3.1, value: 217, isNew: false, isBest: true };
    game.today = [...game.today, { speciesId: "koi", kg: 3.1, value: 217 }];
    game.inventory = [...game.inventory, { speciesId: "koi", kg: 3.1, value: 217 }];
  } else if (name === "shop") {
    game.waterIdx = 2;
    game.unlocked = [true, true, true];
    game.phase = "idle";
    game.tab = "shop";
    game.message = "Moon Reef. Deep blue water under a paper moon.";
    game.messageUntil = game.t + 99;
  } else if (name === "journal") {
    game.phase = "idle";
    game.tab = "journal";
  } else if (name === "title") {
    game.screen = "title";
    game.phase = "idle";
  }
  game.dirty = true;
  // Freeze the staged moment: the screenshot helper reads this flag.
  game.frozen = true;
}
