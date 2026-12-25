
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const layanBar = document.querySelector("#layanHealth");
const meBar = document.querySelector("#meHealth");
const statusText = document.querySelector("footer");

const FLOOR = 365;
const keys = {};
let running = false;
let gameOver = false;
let lastTime = 0;
let particles = [];
let projectiles = [];
let shake = 0;
let elapsed = 0;

const layan = {
  x: 180, y: FLOOR, vx: 0, vy: 0,
  hp: 100, facing: 1, color: "#ff83bd",
  attack: 0, attackType: "", cooldown: 0,
  specialCooldown: 0, jump: false
};

const me = {
  x: 730, y: FLOOR, vx: 0, vy: 0,
  hp: 100, facing: -1, color: "#ffbd79",
  attack: 0, attackType: "", cooldown: 0,
  specialCooldown: 0, jump: false
};

function resetGame() {
  Object.assign(layan, {
    x: 180, y: FLOOR, vx: 0, vy: 0,
    hp: 100, facing: 1, attack: 0,
    attackType: "", cooldown: 0,
    specialCooldown: 0, jump: false
  });

  Object.assign(me, {
    x: 730, y: FLOOR, vx: 0, vy: 0,
    hp: 100, facing: -1, attack: 0,
    attackType: "", cooldown: 0,
    specialCooldown: 0, jump: false
  });

  particles = [];
  projectiles = [];
  gameOver = false;
  elapsed = 0;
  updateHUD();
}

function updateHUD() {
  layanBar.style.width = Math.max(0, layan.hp) + "%";
  meBar.style.width = Math.max(0, me.hp) + "%";
}

function startGame() {
  resetGame();
  running = true;
  overlay.classList.add("hidden");
  statusText.textContent = "FIGHT! ♡";
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

startButton.addEventListener("click", startGame);

window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  keys[k] = true;

  if ([" ", "arrowleft", "arrowright", "arrowup"].includes(k)) {
    e.preventDefault();
  }

  if (k === "enter" && !running) startGame();
  if (k === "w" && running) jump(layan);
  if (k === "j" && running) attack(layan, "punch");
  if (k === "k" && running) attack(layan, "kick");
  if (k === "l" && running) special();
});

window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

document.querySelectorAll("[data-key]").forEach(button => {
  const key = button.dataset.key;

  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    keys[key] = true;

    if (key === "w") jump(layan);
    if (key === "j") attack(layan, "punch");
    if (key === "k") attack(layan, "kick");
    if (key === "l") special();
  });

  ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
    button.addEventListener(event, () => keys[key] = false);
  });
});

function jump(fighter) {
  if (fighter.y >= FLOOR && !fighter.jump) {
    fighter.vy = -13;
    fighter.jump = true;
  }
}

function attack(fighter, type) {
  if (fighter.cooldown > 0 || !running) return;

  fighter.attack = type === "kick" ? 0.28 : 0.2;
  fighter.attackType = type;
  fighter.cooldown = type === "kick" ? 0.55 : 0.38;

  const opponent = fighter === layan ? me : layan;
  const distance = Math.abs(fighter.x - opponent.x);

  if (distance < (type === "kick" ? 115 : 95) &&
      Math.abs(fighter.y - opponent.y) < 85) {
    const damage = type === "kick" ? 13 : 8;
    opponent.hp = Math.max(0, opponent.hp - damage);
    opponent.vx = fighter.facing * (type === "kick" ? 8 : 5);
    shake = 8;
    burst(opponent.x, opponent.y - 65, "#ff9acb", 12);
    updateHUD();
    checkWinner();
  }
}

function special() {
  if (layan.specialCooldown > 0 || !running) return;

  layan.specialCooldown = 3.5;
  projectiles.push({
    x: layan.x + layan.facing * 35,
    y: layan.y - 85,
    vx: layan.facing * 11,
    life: 1.5
  });

  burst(layan.x, layan.y - 85, "#ff65b1", 18);
}

function burst(x, y, color, amount) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 5;

    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4 + Math.random() * 0.5,
      color,
      size: 2 + Math.random() * 5
    });
  }
}

function checkWinner() {
  if (layan.hp <= 0 || me.hp <= 0) {
    gameOver = true;
    running = false;

    const layanWon = me.hp <= 0;

    overlay.querySelector("p:first-child").textContent =
      "THE FIGHT IS OVER";

    overlay.querySelector("h2").textContent =
      layanWon ? "LAYAN WINS! ♡" : "YOU WIN... FOR NOW";

    overlay.querySelector("p:nth-of-type(2)").textContent =
      layanWon
        ? "She got her revenge. She always does. ❤️"
        : "You survived. Better apologize anyway.";

    startButton.textContent = "FIGHT AGAIN ↻";
    overlay.classList.remove("hidden");
    statusText.textContent = layanWon ? "LAYAN IS THE CHAMPION!" : "THE BOSS WINS!";
  }
}

function update(dt) {
  elapsed += dt;

  for (const fighter of [layan, me]) {
    fighter.cooldown = Math.max(0, fighter.cooldown - dt);
    fighter.specialCooldown = Math.max(0, fighter.specialCooldown - dt);
    fighter.attack = Math.max(0, fighter.attack - dt);

    fighter.vy += 32 * dt;
    fighter.y += fighter.vy;
    fighter.x += fighter.vx;

    fighter.vx *= Math.pow(0.02, dt);

    if (fighter.y >= FLOOR) {
      fighter.y = FLOOR;
      fighter.vy = 0;
      fighter.jump = false;
    }

    fighter.x = Math.max(45, Math.min(855, fighter.x));
  }

  // Layan's movement
  if (keys.a) layan.vx = -250;
  if (keys.d) layan.vx = 250;

  // Face the opponent
  layan.facing = me.x >= layan.x ? 1 : -1;
  me.facing = layan.x >= me.x ? 1 : -1;

  // Boss AI
  const distance = Math.abs(me.x - layan.x);

  if (me.cooldown <= 0 && me.attack <= 0) {
    if (distance > 105) {
      me.vx = me.x > layan.x ? -125 : 125;
    } else if (Math.random() < 0.035) {
      attack(me, Math.random() > 0.5 ? "kick" : "punch");
    }
  }

  // Heart projectiles
  projectiles.forEach(p => {
    p.x += p.vx;
    p.life -= dt;

    if (Math.abs(p.x - me.x) < 38 && Math.abs(p.y - (me.y - 80)) < 55) {
      if (!p.hit) {
        me.hp = Math.max(0, me.hp - 22);
        me.vx = 9 * layan.facing;
        p.hit = true;
        shake = 12;
        burst(me.x, me.y - 70, "#ff62b0", 20);
        updateHUD();
        checkWinner();
      }
      p.life = 0;
    }
  });

  projectiles = projectiles.filter(p => p.life > 0);

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 8 * dt;
    p.life -= dt;
  });

  particles = particles.filter(p => p.life > 0);
  shake = Math.max(0, shake - 30 * dt);
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, 450);
  sky.addColorStop(0, "#291638");
  sky.addColorStop(0.55, "#71385f");
  sky.addColorStop(1, "#f28c9e");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 450);

  // Sunset
  ctx.fillStyle = "#ffc0a0";
  ctx.beginPath();
  ctx.arc(480, 180, 75, 0, Math.PI * 2);
  ctx.fill();

  // Skyline
  for (let i = 0; i < 14; i++) {
    const x = i * 75;
    const height = 55 + (i * 37 % 90);

    ctx.fillStyle = "#29172f";
    ctx.fillRect(x, 285 - height, 55, height + 100);

    ctx.fillStyle = "#ffbd9c";
    for (let j = 0; j < 3; j++) {
      ctx.fillRect(x + 10 + j * 14, 300 - height + 15, 5, 7);
    }
  }

  // Floor
  ctx.fillStyle = "#24152e";
  ctx.fillRect(0, FLOOR + 3, 960, 85);

  ctx.fillStyle = "#ff8ab9";
  ctx.fillRect(0, FLOOR + 3, 960, 3);

  for (let x = 0; x < 960; x += 60) {
    ctx.fillStyle = "#56304d";
    ctx.fillRect(x, FLOOR + 35, 35, 2);
  }
}

function drawFighter(f, name) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  const moving = Math.abs(f.vx) > 15;
  const bob = moving ? Math.sin(elapsed * 14) * 3 : Math.sin(elapsed * 4) * 2;

  // Shadow
  ctx.fillStyle = "#140c20aa";
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = name === "LAYAN" ? "#ffb4d5" : "#ffc68f";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(-9, -32);
  ctx.lineTo(-13, -5);
  ctx.moveTo(9, -32);
  ctx.lineTo(13, -5);
  ctx.stroke();

  // Body
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.roundRect(-20, -83 + bob, 40, 52, 12);
  ctx.fill();

  // Head
  ctx.fillStyle = "#ffd6c7";
  ctx.beginPath();
  ctx.arc(0, -102 + bob, 19, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = name === "LAYAN" ? "#351b37" : "#3b2830";
  ctx.beginPath();
  ctx.arc(-2, -108 + bob, 20, Math.PI, Math.PI * 2);
  ctx.fill();

  if (name === "LAYAN") {
    ctx.beginPath();
    ctx.moveTo(-18, -107 + bob);
    ctx.quadraticCurveTo(-38, -85, -28, -50);
    ctx.lineTo(-17, -72);
    ctx.fill();
  }

  // Eyes
  ctx.fillStyle = "#382039";
  ctx.beginPath();
  ctx.arc(7, -103 + bob, 2, 0, Math.PI * 2);
  ctx.fill();

  // Arms
  ctx.strokeStyle = "#ffd6c7";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-15, -70 + bob);
  ctx.lineTo(-26, -48 + bob);
  ctx.moveTo(15, -70 + bob);

  if (f.attack > 0) {
    ctx.lineTo(50, -73 + bob);
  } else {
    ctx.lineTo(27, -48 + bob);
  }

  ctx.stroke();

  // Attack flash
  if (f.attack > 0) {
    ctx.strokeStyle = "#fff1ad";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(45, -70, 23, -1, 1);
    ctx.stroke();
  }

  ctx.restore();

  ctx.fillStyle = "#fff";
  ctx.font = "bold 14px Arial";
  ctx.textAlign = "center";
  ctx.fillText(name, f.x, f.y - 145);
}

function draw() {
  ctx.save();

  if (shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake
    );
  }

  drawBackground();
  drawFighter(layan, "LAYAN");
  drawFighter(me, "ME");

  // Heart blasts
  projectiles.forEach(p => {
    ctx.fillStyle = "#ff5eaa";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ff5eaa";
    ctx.font = "32px Arial";
    ctx.fillText("♥", p.x, p.y);
    ctx.shadowBlur = 0;
  });

  // Particles
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
  ctx.restore();
}

function loop(now) {
  if (!running) return;

  const dt = Math.min((now - lastTime) / 1000, 0.04);
  lastTime = now;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

draw();

