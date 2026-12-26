(() => {
  "use strict";

  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const overlay = document.querySelector("#overlay");
  const scoreEl = document.querySelector("#score");
  const bestEl = document.querySelector("#best");
  const livesEl = document.querySelector("#lives");
  const sectorEl = document.querySelector("#sector");
  const statusEl = document.querySelector("#status");
  const eyebrowEl = document.querySelector("#eyebrow");
  const titleEl = document.querySelector("#title");
  const descriptionEl = document.querySelector("#description");
  const startButton = document.querySelector("#start");
  const pauseButton = document.querySelector("#pause");
  const soundButton = document.querySelector("#sound");
  const toast = document.querySelector("#toast");

  const savedBest = Number(localStorage.getItem("starDashBest") || 0);
  let best = savedBest;
  let score = 0;
  let state = "menu";
  let lastTime = 0;
  let shownSector = 1;
  let rockTimer = 0;
  let starTimer = 0;
  let cellTimer = 0;
  let pointerX = null;
  let soundOn = false;
  let audioContext;
  let toastTimer;
  let width = 0;
  let height = 0;

  const ship = { x: 0, y: 0, speed: 360, invulnerable: 0, flash: 0 };
  let lives = 3;

  const keys = new Set();
  const rocks = [];
  const stars = [];
  const cells = [];
  const particles = [];
  const sky = [];

  const format = number => String(Math.floor(number)).padStart(5, "0");
  bestEl.textContent = format(best);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ship.y = height - 58;
    ship.x = Math.max(20, Math.min(ship.x || width / 2, width - 20));

    sky.length = 0;
    for (let i = 0; i < 100; i++) {
      sky.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.3,
        speed: Math.random() * 24 + 9,
        alpha: Math.random() * 0.55 + 0.2
      });
    }

    render(0);
  }

  new ResizeObserver(resize).observe(canvas);

  function tone(frequency, duration = 0.08, type = "sine") {
    if (!soundOn) return;

    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
      );

      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    } catch (_) {
      // Sound is optional; the game still works without it.
    }
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1250);
  }

  function updateHud() {
    scoreEl.textContent = format(score);
    bestEl.textContent = format(best);
    livesEl.textContent =
      `${"♥ ".repeat(lives).trim()}${"♡ ".repeat(3 - lives)}`;
    sectorEl.textContent = String(1 + Math.floor(score / 500)).padStart(2, "0");
  }

  function startGame() {
    score = 0;
    shownSector = 1;
    lives = 3;
    rocks.length = 0;
    stars.length = 0;
    cells.length = 0;
    particles.length = 0;
    rockTimer = 0.65;
    starTimer = 1.1;
    cellTimer = 8;
    ship.x = width / 2;
    ship.invulnerable = 0;
    ship.flash = 0;
    state = "playing";

    overlay.classList.add("hidden");
    pauseButton.disabled = false;
    pauseButton.textContent = "Ⅱ";
    statusEl.textContent = "FLIGHT IN PROGRESS";
    updateHud();
    tone(520, 0.16);

    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function pauseGame() {
    if (state === "playing") {
      state = "paused";
      pauseButton.textContent = "▶";
      eyebrowEl.textContent = "FLIGHT PAUSED";
      titleEl.innerHTML = "Take a<br><em>breather</em>";
      descriptionEl.textContent =
        "Your ship is holding position. Ready when you are.";
      startButton.innerHTML = "RESUME FLIGHT <span>→</span>";
      overlay.classList.remove("hidden");
      statusEl.textContent = "PAUSED · PRESS P TO RESUME";
    } else if (state === "paused") {
      state = "playing";
      overlay.classList.add("hidden");
      pauseButton.textContent = "Ⅱ";
      statusEl.textContent = "FLIGHT IN PROGRESS";
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function endGame() {
    state = "over";
    pauseButton.disabled = true;

    const finalScore = Math.floor(score);
    const isRecord = finalScore > best;

    if (isRecord) {
      best = finalScore;
      localStorage.setItem("starDashBest", String(best));
    }

    updateHud();
    statusEl.textContent = `MISSION OVER · SCORE ${format(finalScore)}`;
    eyebrowEl.textContent = isRecord ? "NEW PERSONAL BEST" : "MISSION COMPLETE";
    titleEl.innerHTML = "Run<br><em>complete</em>";
    descriptionEl.innerHTML =
      `You scored <strong>${format(finalScore)}</strong> points.<br>` +
      `${isRecord ? "A new record. Excellent flying." : "Can you beat your best?"}`;
    startButton.innerHTML = "FLY AGAIN <span>→</span>";
    overlay.classList.remove("hidden");
    tone(150, 0.28, "triangle");
  }

  startButton.addEventListener("click", () => {
    if (state === "paused") {
      pauseGame();
    } else {
      startGame();
    }
  });

  pauseButton.addEventListener("click", pauseGame);

  soundButton.addEventListener("click", () => {
    soundOn = !soundOn;
    soundButton.textContent = soundOn ? "♫" : "♪";
    soundButton.setAttribute(
      "aria-label",
      soundOn ? "Turn sound off" : "Turn sound on"
    );
    tone(600);
  });

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }

    keys.add(key);

    if (
      (key === "p" || key === "escape") &&
      (state === "playing" || state === "paused")
    ) {
      pauseGame();
    }

    if (
      (key === "enter" || key === " ") &&
      (state === "menu" || state === "over")
    ) {
      startGame();
    }
  });

  window.addEventListener("keyup", event => {
    keys.delete(event.key.toLowerCase());
  });

  window.addEventListener("blur", () => {
    if (state === "playing") pauseGame();
  });

  canvas.addEventListener("pointerdown", event => {
    if (state !== "playing") return;
    pointerX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (pointerX !== null) pointerX = event.clientX;
  });

  canvas.addEventListener("pointerup", () => pointerX = null);
  canvas.addEventListener("pointercancel", () => pointerX = null);

  function makeRock() {
    const r = 13 + Math.random() * 15;

    rocks.push({
      x: r + Math.random() * Math.max(1, width - r * 2),
      y: -r,
      r,
      rotation: Math.random() * 6,
      spin: (Math.random() - 0.5) * 2,
      speed: 145 + Math.random() * 80 + Math.min(score * 0.22, 150),
      points: Array.from(
        { length: 9 },
        () => 0.78 + Math.random() * 0.34
      )
    });
  }

  function burst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 150;

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.3 + Math.random() * 0.35,
        maxLife: 0.65,
        color,
        size: 2 + Math.random() * 2
      });
    }
  }

  function loop(time) {
    if (state !== "playing") return;

    const dt = Math.min((time - lastTime) / 1000, 0.035);
    lastTime = time;

    update(dt);
    render(dt);

    if (state === "playing") {
      requestAnimationFrame(loop);
    }
  }

  function update(dt) {
    score += dt * (10 + Math.floor(score / 500) * 1.5);
    ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    ship.flash += dt * 20;

    rockTimer -= dt;
    starTimer -= dt;
    cellTimer -= dt;

    const sector = 1 + Math.floor(score / 500);

    if (rockTimer <= 0) {
      makeRock();
      rockTimer =
        Math.max(0.24, 0.88 - sector * 0.055) + Math.random() * 0.28;
    }

    if (starTimer <= 0) {
      stars.push({
        x: 20 + Math.random() * Math.max(1, width - 40),
        y: -16,
        r: 9,
        speed: 125 + sector * 8,
        spin: Math.random() * 6
      });
      starTimer = 1.9 + Math.random() * 1.7;
    }

    if (cellTimer <= 0 && lives < 3) {
      cells.push({
        x: 25 + Math.random() * Math.max(1, width - 50),
        y: -18,
        r: 11,
        speed: 105
      });
      cellTimer = 10 + Math.random() * 6;
    }

    const left = keys.has("arrowleft") || keys.has("a");
    const right = keys.has("arrowright") || keys.has("d");

    if (left) ship.x -= ship.speed * dt;
    if (right) ship.x += ship.speed * dt;

    if (pointerX !== null) {
      const rect = canvas.getBoundingClientRect();
      const target = (pointerX - rect.left) / rect.width * width;
      ship.x += (target - ship.x) * Math.min(1, dt * 13);
    }

    ship.x = Math.max(18, Math.min(width - 18, ship.x));

    for (let i = rocks.length - 1; i >= 0; i--) {
      const rock = rocks[i];
      rock.y += rock.speed * dt;
      rock.rotation += rock.spin * dt;

      if (
        ship.invulnerable <= 0 &&
        Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.r + 12
      ) {
        rocks.splice(i, 1);
        burst(rock.x, rock.y, "#ff75bb", 14);
        lives--;
        ship.invulnerable = 1.35;
        tone(180, 0.16, "sawtooth");
        updateHud();

        if (lives <= 0) {
          endGame();
          return;
        }

        showToast("SHIELD HIT · " + lives + " LEFT");
        continue;
      }

      if (rock.y > height + rock.r) {
        rocks.splice(i, 1);
      }
    }

    for (let i = stars.length - 1; i >= 0; i--) {
      const star = stars[i];
      star.y += star.speed * dt;
      star.spin += dt * 3;

      if (Math.hypot(star.x - ship.x, star.y - ship.y) < star.r + 14) {
        score += 75;
        burst(star.x, star.y, "#ffda76", 12);
        stars.splice(i, 1);
        tone(820, 0.12);
        showToast("STAR +75");
      } else if (star.y > height + 20) {
        stars.splice(i, 1);
      }
    }

    for (let i = cells.length - 1; i >= 0; i--) {
      const cell = cells[i];
      cell.y += cell.speed * dt;

      if (Math.hypot(cell.x - ship.x, cell.y - ship.y) < cell.r + 15) {
        lives = Math.min(3, lives + 1);
        score += 25;
        burst(cell.x, cell.y, "#70e1ed", 16);
        cells.splice(i, 1);
        updateHud();
        tone(680, 0.18);
        showToast("SHIELD RESTORED");
      } else if (cell.y > height + 20) {
        cells.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;

      if (particle.life <= 0) {
        particles.splice(i, 1);
      }
    }

    updateHud();

    const currentSector = 1 + Math.floor(score / 500);
    if (currentSector > shownSector) {
      shownSector = currentSector;
      showToast("SECTOR " + String(currentSector).padStart(2, "0"));
    }
  }

  function drawShip() {
    if (ship.invulnerable > 0 && Math.floor(ship.flash) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.fillStyle = "#70e1ed";
    ctx.shadowColor = "#70e1ed";
    ctx.shadowBlur = 18;

    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, 13);
    ctx.lineTo(4, 8);
    ctx.lineTo(0, 15);
    ctx.lineTo(-4, 8);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f4f5ff";
    ctx.beginPath();
    ctx.ellipse(0, -3, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff75bb";
    ctx.beginPath();
    ctx.moveTo(-4, 13);
    ctx.lineTo(0, 21 + Math.random() * 5);
    ctx.lineTo(4, 13);
    ctx.fill();

    ctx.restore();
  }

  function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rotation);
    ctx.fillStyle = "#9076b1";
    ctx.strokeStyle = "#c9b0e6";
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    rock.points.forEach((point, i) => {
      const angle = i / rock.points.length * Math.PI * 2;
      const x = Math.cos(angle) * rock.r * point;
      const y = Math.sin(angle) * rock.r * point;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(star) {
    ctx.save();
    ctx.translate(star.x, star.y);
    ctx.rotate(star.spin);
    ctx.shadowColor = "#ffda76";
    ctx.shadowBlur = 17;
    ctx.fillStyle = "#ffda76";
    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? star.r * 0.43 : star.r;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCell(cell) {
    ctx.save();
    ctx.translate(cell.x, cell.y);
    ctx.shadowColor = "#70e1ed";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#70e1ed";
    ctx.beginPath();
    ctx.arc(0, 0, cell.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#10213a";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+", 0, 0);
    ctx.restore();
  }

  function render(dt) {
    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#080f26");
    gradient.addColorStop(1, "#111a36");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    for (const star of sky) {
      if (state === "playing") {
        star.y += star.speed * dt;
      }
      if (star.y > height) {
        star.y = 0;
      }

      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = "#c3d2f0";
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    for (const rock of rocks) drawRock(rock);
    for (const star of stars) drawStar(star);
    for (const cell of cells) drawCell(cell);

    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }

    ctx.globalAlpha = 1;
    drawShip();
  }

  resize();
})();