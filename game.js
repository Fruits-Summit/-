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
        overlayEyebrow.textContent = "YOUR ADVENTURE STARTS HERE";
        overlayTitle.textContent = "冒険に出発しよう";
        overlayMessage.textContent = "足場を飛び越えて、きらめくコインを集めよう。";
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
    sky.addColorStop(0, "#75c8e8");
    sky.addColorStop(1, "#d5f1e7");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "rgba(255, 242, 183, 0.9)";
    ctx.beginPath();
    ctx.arc(790, 94, 37, 0, Math.PI * 2);
    ctx.fill();

    drawClouds(0.18, "#effcf3", 0.78);
    drawHills(0.28, "#9bd5c5", 400, 90);
    drawHills(0.48, "#6fbcae", 435, 115);
}

function drawClouds(speed, color, alpha) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 10; i += 1) {
        const baseX = i * 210 - cameraX * speed;
        const x = ((baseX % (WIDTH + 260)) + WIDTH + 260) % (WIDTH + 260) - 100;
        const y = 76 + (i % 3) * 53;
        ctx.beginPath();
        ctx.ellipse(x, y, 34, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 25, y - 9, 24, 17, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 49, y, 32, 12, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function drawHills(speed, color, y, height) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = -160; x <= WIDTH + 200; x += 160) {
        const worldX = x + cameraX * speed;
        const localX = x - (cameraX * speed % 160);
        const peakY = y - ((Math.floor(worldX / 160) % 2 + 2) % 2) * 32;
        ctx.quadraticCurveTo(localX + 80, peakY - height, localX + 160, peakY);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();
}

function drawPlatforms() {
    for (const platform of platforms) {
        const x = platform.x - cameraX;
        if (x + platform.w < -10 || x > WIDTH + 10) continue;

        ctx.fillStyle = platform.h > 30 ? "#557c58" : "#547e5c";
        ctx.fillRect(x, platform.y, platform.w, platform.h);
        ctx.fillStyle = "#a6e17b";
        ctx.fillRect(x, platform.y, platform.w, 7);
        ctx.fillStyle = "rgba(31, 74, 58, 0.28)";
        for (let tileX = x + 12; tileX < x + platform.w; tileX += 32) {
            ctx.fillRect(tileX, platform.y + 19, 3, 3);
            if (platform.h > 30) ctx.fillRect(tileX + 12, platform.y + 44, 3, 3);
        }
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
    ctx.fillStyle = "#f4f5f2";
    ctx.fillRect(x, 355, 5, 121);
    ctx.fillStyle = "#ff8194";
    ctx.beginPath();
    ctx.moveTo(x + 5, 358);
    ctx.lineTo(x + 47, 372);
    ctx.lineTo(x + 5, 389);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5969a0";
    ctx.fillRect(x - 8, 472, 21, 4);
}

function drawPlayer() {
    const x = player.x - cameraX;
    const y = player.y;
    const stride = player.grounded && Math.abs(player.vx) > 0 ? Math.sin(performance.now() / 65) * 2 : 0;

    ctx.fillStyle = "rgba(24, 47, 60, 0.18)";
    ctx.beginPath();
    ctx.ellipse(x + player.w / 2, y + player.h + 3, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#314a83";
    ctx.fillRect(x + 4, y + 28 + stride, 8, 12 - stride);
    ctx.fillRect(x + 17, y + 28 - stride, 8, 12 + stride);
    ctx.fillStyle = "#f2a36e";
    ctx.fillRect(x + 4, y + 8, 21, 23);
    ctx.fillStyle = "#f8f3dc";
    ctx.fillRect(x + 1, y + 2, 26, 11);
    ctx.fillStyle = "#e97968";
    ctx.fillRect(x + 1, y + 9, 26, 5);
    ctx.fillStyle = "#253248";
    const eyeX = player.facing > 0 ? x + 19 : x + 8;
    ctx.fillRect(eyeX, y + 16, 3, 4);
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
