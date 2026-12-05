const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const overlay = document.querySelector("#game-overlay");
const startButton = document.querySelector("#start-button");
const overlayIcon = document.querySelector("#overlay-icon");
const overlayEyebrow = document.querySelector("#overlay-eyebrow");
const overlayTitle = document.querySelector("#overlay-title");
const overlayMessage = document.querySelector("#overlay-message");
const coinCount = document.querySelector("#coin-count");
const lifeCount = document.querySelector("#life-count");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WORLD_WIDTH = 3600;
const GRAVITY = 0.62;
const MOVE_SPEED = 4.2;
const JUMP_SPEED = -12.4;

const platforms = [
    { x: 0, y: 476, w: 630, h: 100 },
    { x: 730, y: 476, w: 510, h: 100 },
    { x: 1340, y: 476, w: 480, h: 100 },
    { x: 1920, y: 476, w: 530, h: 100 },
    { x: 2550, y: 476, w: 450, h: 100 },
    { x: 3100, y: 476, w: 500, h: 100 },
    { x: 250, y: 378, w: 150, h: 18 },
    { x: 510, y: 320, w: 130, h: 18 },
    { x: 820, y: 382, w: 150, h: 18 },
    { x: 1060, y: 322, w: 145, h: 18 },
    { x: 1450, y: 375, w: 150, h: 18 },
    { x: 1690, y: 316, w: 145, h: 18 },
    { x: 2020, y: 375, w: 150, h: 18 },
    { x: 2260, y: 320, w: 145, h: 18 },
    { x: 2630, y: 378, w: 155, h: 18 },
    { x: 2880, y: 318, w: 145, h: 18 },
    { x: 3210, y: 375, w: 160, h: 18 }
];

const coinStarts = [
    { x: 300, y: 340 }, { x: 560, y: 282 }, { x: 870, y: 344 },
    { x: 1110, y: 284 }, { x: 1500, y: 337 }, { x: 1740, y: 278 },
    { x: 2070, y: 337 }, { x: 2310, y: 282 }
];

const keys = new Set();
let jumpRequested = false;
const player = { x: 60, y: 420, w: 28, h: 40, vx: 0, vy: 0, grounded: false, facing: 1 };
let coins = [];
let collected = 0;
let lives = 3;
let cameraX = 0;
let gameState = "ready";
let previousTime = 0;

function resetGame() {
    player.x = 60;
    player.y = 420;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.facing = 1;
    coins = coinStarts.map((coin) => ({ ...coin, taken: false }));
    collected = 0;
    lives = 3;
    cameraX = 0;
    updateHud();
}

function updateHud() {
    coinCount.textContent = String(collected);
    lifeCount.textContent = String(lives);
}

function showOverlay(kind) {
    overlay.hidden = false;
    if (kind === "ready") {
        overlayIcon.textContent = "✦";
        overlayEyebrow.textContent = "NEON CITY // NIGHT RUN";
        overlayTitle.textContent = "夜の街へ出発しよう";
        overlayMessage.textContent = "ネオン街を駆け抜けて、エネルギーコインを集めよう。";
        startButton.innerHTML = 'ゲームスタート <span aria-hidden="true">→</span>';
    } else if (kind === "won") {
        overlayIcon.textContent = "★";
        overlayEyebrow.textContent = "STAGE CLEAR";
        overlayTitle.textContent = "ゴール！おめでとう";
        overlayMessage.textContent = `コインを ${collected} 枚集めたよ。もう一度冒険する？`;
        startButton.innerHTML = 'もう一度遊ぶ <span aria-hidden="true">↻</span>';
    } else {
        overlayIcon.textContent = "↻";
        overlayEyebrow.textContent = "TRY AGAIN";
        overlayTitle.textContent = "また挑戦しよう";
        overlayMessage.textContent = "ライフがなくなっちゃった。もう一度冒険に出よう！";
        startButton.innerHTML = 'リトライ <span aria-hidden="true">↻</span>';
    }
}

function startGame() {
    resetGame();
    gameState = "playing";
    overlay.hidden = true;
}

function intersects(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function update(delta) {
    const step = Math.min(delta / 16.67, 2);
    const left = keys.has("ArrowLeft") || keys.has("KeyA");
    const right = keys.has("ArrowRight") || keys.has("KeyD");
    player.vx = (Number(right) - Number(left)) * MOVE_SPEED;
    if (player.vx !== 0) player.facing = Math.sign(player.vx);

    if (jumpRequested && player.grounded) {
        player.vy = JUMP_SPEED;
        player.grounded = false;
    }
    jumpRequested = false;

    const oldX = player.x;
    player.x += player.vx * step;
    for (const platform of platforms) {
        if (intersects(player, platform)) {
            player.x = player.vx > 0 ? platform.x - player.w : platform.x + platform.w;
        }
    }

    const oldY = player.y;
    player.vy = Math.min(player.vy + GRAVITY * step, 14);
    player.y += player.vy * step;
    player.grounded = false;
    for (const platform of platforms) {
        if (player.vy >= 0 && oldY + player.h <= platform.y && player.y + player.h >= platform.y &&
            player.x + player.w > platform.x && player.x < platform.x + platform.w) {
            player.y = platform.y - player.h;
            player.vy = 0;
            player.grounded = true;
        } else if (player.vy < 0 && oldY >= platform.y + platform.h &&
            player.y <= platform.y + platform.h && player.x + player.w > platform.x &&
            player.x < platform.x + platform.w) {
            player.y = platform.y + platform.h;
            player.vy = 0;
        }
    }

    player.x = Math.max(0, Math.min(WORLD_WIDTH - player.w, player.x));
    if (player.y > HEIGHT + 120) {
        lives -= 1;
        updateHud();
        if (lives <= 0) {
            gameState = "lost";
            showOverlay("lost");
        } else {
            player.x = Math.max(60, oldX - 100);
            player.y = 360;
            player.vx = 0;
            player.vy = 0;
        }
    }

    for (const coin of coins) {
        if (!coin.taken && intersects(player, { x: coin.x - 12, y: coin.y - 12, w: 24, h: 24 })) {
            coin.taken = true;
            collected += 1;
            updateHud();
        }
    }

    if (player.x > 3450) {
        gameState = "won";
        showOverlay("won");
    }

    const targetCamera = Math.max(0, Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH * 0.38));
    cameraX += (targetCamera - cameraX) * 0.12 * step;
}

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#080b1c");
    sky.addColorStop(0.62, "#12132d");
    sky.addColorStop(1, "#28143d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cityGlow = ctx.createLinearGradient(0, 270, 0, 500);
    cityGlow.addColorStop(0, "rgba(8, 11, 28, 0)");
    cityGlow.addColorStop(1, "rgba(37, 26, 73, 0.75)");
    ctx.fillStyle = cityGlow;
    ctx.fillRect(0, 270, WIDTH, 230);

    for (let i = 0; i < 28; i += 1) {
        const x = ((i * 127 + 43 - cameraX * 0.035) % WIDTH + WIDTH) % WIDTH;
        const y = 20 + ((i * 71 + 19) % 190);
        const radius = i % 6 === 0 ? 1.5 : 0.8;
        ctx.fillStyle = i % 4 === 0 ? "rgba(75, 235, 255, 0.75)" : "rgba(229, 219, 255, 0.48)";
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSkyline(0.12, 510, 92, 245, "#11162d", "#ff3cc7");
    drawSkyline(0.28, 490, 118, 175, "#19182f", "#35eaff");
}

function drawSkyline(speed, baseY, cellWidth, maxHeight, color, accent) {
    const offset = (cameraX * speed) % cellWidth;
    const firstBuilding = Math.floor(cameraX * speed / cellWidth);
    const visibleBuildings = Math.ceil(WIDTH / cellWidth) + 2;

    for (let i = -1; i < visibleBuildings; i += 1) {
        const seed = Math.abs((firstBuilding + i) * 73 + 19);
        const x = i * cellWidth - offset;
        const width = cellWidth * (0.62 + (seed % 22) / 100);
        const height = 55 + (seed * 7) % maxHeight;
        const top = baseY - height;

        ctx.fillStyle = color;
        ctx.fillRect(x, top, width, height);
        ctx.fillStyle = seed % 3 === 0 ? accent : "#292142";
        ctx.fillRect(x + width * 0.25, top - 7, width * 0.5, 7);

        for (let windowY = top + 14, row = 0; windowY < baseY - 10; windowY += 18, row += 1) {
            for (let windowX = x + 9, column = 0; windowX < x + width - 7; windowX += 15, column += 1) {
                if ((seed + row * 3 + column * 5) % 4 === 0) continue;
                ctx.fillStyle = (seed + row + column) % 5 === 0
                    ? "rgba(255, 60, 199, 0.72)"
                    : "rgba(53, 234, 255, 0.58)";
                ctx.fillRect(windowX, windowY, 4, 7);
            }
        }

        if (seed % 4 === 0) {
            ctx.save();
            ctx.shadowColor = accent;
            ctx.shadowBlur = 8;
            ctx.fillStyle = accent;
            ctx.fillRect(x + width - 3, top + 12, 2, Math.min(42, height - 15));
            ctx.restore();
        }
    }
}

function drawPlatforms() {
    for (const platform of platforms) {
        const x = platform.x - cameraX;
        if (x + platform.w < -10 || x > WIDTH + 10) continue;

        ctx.save();
        const surface = ctx.createLinearGradient(x, platform.y, x, platform.y + platform.h);
        surface.addColorStop(0, platform.h > 30 ? "#172542" : "#202344");
        surface.addColorStop(1, "#0b1022");
        ctx.fillStyle = surface;
        ctx.fillRect(x, platform.y, platform.w, platform.h);
        ctx.shadowColor = "#35eaff";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#35eaff";
        ctx.fillRect(x, platform.y, platform.w, 3);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255, 60, 199, 0.78)";
        ctx.fillRect(x + platform.w - 3, platform.y + 3, 3, Math.min(platform.h - 3, 18));
        ctx.fillStyle = "rgba(133, 163, 220, 0.24)";
        for (let tileX = x + 12; tileX < x + platform.w; tileX += 32) {
            ctx.fillRect(tileX, platform.y + 19, 3, 3);
            if (platform.h > 30) ctx.fillRect(tileX + 12, platform.y + 44, 3, 3);
        }
        ctx.restore();
    }
}

function drawCoins(time) {
    for (const coin of coins) {
        if (coin.taken) continue;
        const x = coin.x - cameraX;
        if (x < -20 || x > WIDTH + 20) continue;
        const bob = Math.sin(time / 180 + coin.x) * 3;
        ctx.fillStyle = "#ffd76b";
        ctx.beginPath();
        ctx.ellipse(x, coin.y + bob, 9, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff1b7";
        ctx.fillRect(x - 1, coin.y - 6 + bob, 2, 12);
    }
}

function drawGoal() {
    const x = 3490 - cameraX;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 6, 476);
    ctx.lineTo(x + 6, 386);
    ctx.quadraticCurveTo(x + 6, 364, x + 28, 364);
    ctx.lineTo(x + 44, 364);
    ctx.quadraticCurveTo(x + 66, 364, x + 66, 386);
    ctx.lineTo(x + 66, 476);
    ctx.closePath();
    const portal = ctx.createLinearGradient(x, 364, x + 66, 476);
    portal.addColorStop(0, "rgba(255, 60, 199, 0.24)");
    portal.addColorStop(1, "rgba(53, 234, 255, 0.12)");
    ctx.fillStyle = portal;
    ctx.fill();
    ctx.shadowColor = "#ff3cc7";
    ctx.shadowBlur = 14;
    ctx.strokeStyle = "#ff3cc7";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.shadowColor = "#35eaff";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "#35eaff";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
}

function drawPlayer() {
    const x = player.x - cameraX;
    const y = player.y;
    const stride = player.grounded && Math.abs(player.vx) > 0 ? Math.sin(performance.now() / 65) * 2 : 0;

    ctx.fillStyle = "rgba(4, 6, 18, 0.62)";
    ctx.beginPath();
    ctx.ellipse(x + player.w / 2, y + player.h + 3, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#090d20";
    ctx.fillRect(x + 4, y + 28 + stride, 8, 12 - stride);
    ctx.fillRect(x + 17, y + 28 - stride, 8, 12 + stride);
    ctx.fillStyle = "#242044";
    ctx.fillRect(x + 4, y + 8, 21, 23);
    ctx.fillStyle = "#ff3cc7";
    ctx.fillRect(x + 4, y + 9, 3, 18);
    ctx.fillStyle = "#16152e";
    ctx.fillRect(x + 1, y + 2, 26, 11);
    ctx.save();
    ctx.shadowColor = "#35eaff";
    ctx.shadowBlur = 9;
    ctx.fillStyle = "#35eaff";
    ctx.fillRect(x + 3, y + 12, 22, 5);
    ctx.restore();
    ctx.fillStyle = "#c8ffff";
    ctx.fillRect(x + (player.facing > 0 ? 17 : 7), y + 13, 5, 2);
    ctx.fillStyle = "#ff3cc7";
    ctx.fillRect(x + 3, y + 26, 22, 3);
    ctx.fillStyle = "#35eaff";
    ctx.fillRect(x + 5, y + 32, 6, 2);
    ctx.fillRect(x + 18, y + 32, 6, 2);
}

function draw(time) {
    drawBackground();
    drawPlatforms();
    drawCoins(time);
    drawGoal();
    drawPlayer();
}

function frame(time) {
    const delta = previousTime ? time - previousTime : 16.67;
    previousTime = time;
    if (gameState === "playing") update(delta);
    draw(time);
    requestAnimationFrame(frame);
}

startButton.addEventListener("click", startGame);
window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) event.preventDefault();
    if (["ArrowUp", "KeyW", "Space"].includes(event.code) && !keys.has(event.code)) jumpRequested = true;
    keys.add(event.code);
    if ((event.code === "Enter" || event.code === "Space") && gameState !== "playing") startGame();
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());

resetGame();
showOverlay("ready");
requestAnimationFrame(frame);
