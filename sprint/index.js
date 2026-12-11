import kaplay from "kaplay";
import { music } from "./music.js";

kaplay({ background: [135, 206, 235] });

const GROUND_Y = 480;
const PLAYER_X = 120;
const START_SPEED = 380;
const MAX_SPEED = 1400;
const ACCEL = 28; // px/s gained per second

setGravity(2800);

scene("game", () => {
  let speed = START_SPEED;
  let distance = 0;

  // The runner stays put; the world scrolls right to left.
  const player = add([
    rect(40, 40),
    pos(PLAYER_X, GROUND_Y - 40),
    color(255, 90, 60),
    outline(3),
    area(),
    body(),
    "player",
  ]);

  add([
    rect(width(), height() - GROUND_Y),
    pos(0, GROUND_Y),
    color(80, 160, 70),
    outline(3),
    area(),
    body({ isStatic: true }),
  ]);

  // Clouds for a sense of motion
  function spawnCloud(x) {
    add([
      rect(rand(60, 120), rand(20, 36), { radius: 12 }),
      pos(x, rand(30, 220)),
      color(255, 255, 255),
      opacity(0.8),
      z(-1),
      "cloud",
      { parallax: rand(0.2, 0.5) },
    ]);
  }
  for (let i = 0; i < 6; i++) spawnCloud(rand(0, width()));

  const scoreLabel = add([
    text("0", { size: 32 }),
    pos(24, 20),
    color(0, 0, 0),
    fixed(),
    z(10),
  ]);

  // Two jumps per airtime. Walking off an edge counts as the first jump.
  let jumpsUsed = 0;
  player.onGround(() => (jumpsUsed = 0));
  function jump() {
    if (player.isGrounded()) jumpsUsed = 0;
    else if (jumpsUsed === 0) jumpsUsed = 1;
    if (jumpsUsed >= 2) return;
    jumpsUsed++;
    player.jump(950);
  }
  onKeyPress("space", jump);
  onKeyPress("up", jump);
  onClick(jump);

  // Squares are solid: land on top safely, but hitting the side is fatal.
  function spawnSquare(x, w, h) {
    add([
      rect(w, h),
      pos(x, GROUND_Y - h),
      color(60, 60, 70),
      outline(3),
      area(),
      body({ isStatic: true }),
      "obstacle",
      "square",
    ]);
  }

  function spawnObstacle() {
    const x = width() + 20;
    let length = 0; // horizontal extent of what we spawned, in px
    const roll = rand();
    // 0 at the start, 1 once you've run far enough (score 1500).
    const hard = Math.min(1, distance / 10 / 1500);
    if (roll < 0.4 + hard * 0.15) {
      // Triangles are deadly on any contact. Later on they come in clusters.
      const count = chance(0.3 + hard * 0.4) ? choose([2, 3]) : 1;
      const w = choose([40, 50, 60]);
      const h = choose([40, 50, 60, 90, 120]);
      for (let i = 0; i < count; i++) {
        add([
          polygon([vec2(0, h), vec2(w / 2, 0), vec2(w, h)]),
          pos(x + i * w, GROUND_Y - h),
          color(200, 40, 60),
          outline(3),
          area(),
          "obstacle",
          "triangle",
        ]);
      }
      length = count * w;
    } else if (roll < 0.7) {
      // Staircase: each step is taller than the last, so you must hop up each one.
      // Steps are wide enough to land and jump again at the current speed.
      const steps = choose([2, 3, 4, 5]);
      const w = Math.max(120, Math.round(speed * 0.4));
      for (let i = 0; i < steps; i++) {
        spawnSquare(x + i * w, w, 40 * (i + 1));
      }
      length = steps * w;
    } else {
      // Tall ones (160+) can't be cleared in one jump; double jump onto them.
      const h = choose([40, 60, 80, 160, 200, 240]);
      const w = h >= 160 ? choose([80, 120]) : choose([30, 40, 60]);
      spawnSquare(x, w, h);
      length = w;
    }
    // Gap shrinks a little as speed rises, but stays jumpable.
    const gap = rand(0.7, 1.4) * (1 - hard * 0.3) * (START_SPEED / speed) ** 0.5;
    wait(gap + 0.4 + length / speed, spawnObstacle);
  }
  wait(1, spawnObstacle);

  onUpdate("obstacle", (o) => {
    o.move(-speed, 0);
    if (o.pos.x + o.width < -50) destroy(o);
  });

  onUpdate("cloud", (c) => {
    c.move(-speed * c.parallax, 0);
    if (c.pos.x + c.width < 0) {
      destroy(c);
      spawnCloud(width() + 20);
    }
  });

  onUpdate(() => {
    // Standing on a scrolling square would carry the player along with it.
    player.pos.x = PLAYER_X;
    speed = Math.min(MAX_SPEED, speed + dt() * ACCEL);
    distance += speed * dt();
    music.setTempo(1 + ((speed - START_SPEED) / (MAX_SPEED - START_SPEED)) * 0.4);
    scoreLabel.text = String(Math.floor(distance / 10));
  });

  const die = () => go("gameover", Math.floor(distance / 10));

  player.onCollide("triangle", die);
  player.onCollide("square", (sq) => {
    // Safe only if the player's feet are at the square's top edge.
    if (player.pos.y + player.height > sq.pos.y + 24) die();
  });
});

scene("gameover", (score) => {
  const best = Math.max(score, Number(localStorage.getItem("sprint-best") || 0));
  localStorage.setItem("sprint-best", best);

  add([text("Game Over", { size: 64 }), pos(center().x, 160), anchor("center"), color(0, 0, 0)]);
  add([text(`Score: ${score}   Best: ${best}`, { size: 32 }), pos(center().x, 250), anchor("center"), color(0, 0, 0)]);
  music.setTempo(1);
  add([text("Press space to retry", { size: 24 }), pos(center().x, 320), anchor("center"), color(0, 0, 0)]);

  onKeyPress("space", () => go("game"));
  onClick(() => go("game"));
});

scene("start", () => {
  add([text("SPRINT", { size: 80 }), pos(center().x, 180), anchor("center"), color(0, 0, 0)]);
  add([text("Space to jump (twice for double jump)", { size: 28 }), pos(center().x, 280), anchor("center"), color(0, 0, 0)]);
  add([text("M to mute", { size: 18 }), pos(center().x, 330), anchor("center"), color(0, 0, 0)]);
  const begin = () => {
    music.start();
    go("game");
  };
  onKeyPress("space", begin);
  onClick(begin);
});

onKeyPress("m", () => music.toggleMute());

go("start");
