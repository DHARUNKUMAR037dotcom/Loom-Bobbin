const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const levelText = $("level");
const scoreText = $("score");
const bestText = $("bestScore");
const spoolText = $("spool");
const seamsText = $("seams");

const spoolFill = $("spoolFill");
const seamFill = $("seamFill");

const overlay = $("overlay");
const overlayTitle = $("overlayTitle");
const overlayMessage = $("overlayMessage");
const startBtn = $("startBtn");
const pauseBtn = $("pauseBtn");
const nextBtn = $("nextBtn");
const gameStatus = $("gameStatus");

let level = 1;
let score = 0;
let best = Number(localStorage.getItem("loomBobbinBestScore")) || 0;

let spool = 100;
let seams = 0;
let targetSeams = 5;

let running = false;
let paused = false;
let gameEnded = false;

let lastTime = 0;
let animationId = null;
let windCooldown = 0;
let phaseTimer = 0;
let barrierPhase = 0;

let moveLeft = false;
let moveRight = false;

let thread = [];
let obstacles = [];
let particles = [];

const colors = ["#ef5555", "#f0ad45", "#48d9dc"];

const shuttle = {
x: 450,
y: 350,
speed: 300
};

const bobbins = [
{ x: 280, y: 350, radius: 27 },
{ x: 620, y: 350, radius: 27 }
];

function resetLevel() {

running = false;
paused = false;
gameEnded = false;

spool = 100;
seams = 0;

shuttle.x = 450;

thread = [];
particles = [];
obstacles = [];

windCooldown = 0;
phaseTimer = 0;
barrierPhase = 0;

targetSeams = level === 1 ? 5 : 8;

moveLeft = false;
moveRight = false;

if (level === 2) {

    for (let i = 0; i < 5; i++) {

        obstacles.push({
            x: 120 + i * 160,
            y: 210 + Math.random() * 100,
            width: 90,
            speed: 90 + Math.random() * 80
        });

    }

}

pauseBtn.disabled = true;
pauseBtn.textContent = "Ⅱ PAUSE";
nextBtn.disabled = true;

updateHUD();
draw();

overlay.style.display = "flex";

overlayTitle.textContent = "LEVEL " + level;

overlayMessage.textContent =
    level === 1
    ? "Complete 5 seams. Avoid dangerous barriers!"
    : "Final challenge! Avoid tangled threads and complete 8 seams.";

startBtn.textContent = "START LEVEL " + level;

gameStatus.textContent = "Complete " + targetSeams + " seams!";

}

function updateHUD() {

levelText.textContent = level;
scoreText.textContent = score;
bestText.textContent = best;

spoolText.textContent = Math.ceil(spool);
seamsText.textContent = seams + "/" + targetSeams;

spoolFill.style.width = spool + "%";

seamFill.style.width =
    (seams / targetSeams * 100) + "%";

if (spool > 50) {
    spoolFill.style.background = "#55d68b";
} else if (spool > 25) {
    spoolFill.style.background = "#f0ad45";
} else {
    spoolFill.style.background = "#ef5555";
}

}

function startGame() {

if (gameEnded || running) return;

running = true;
paused = false;

overlay.style.display = "none";

pauseBtn.disabled = false;
pauseBtn.textContent = "Ⅱ PAUSE";

lastTime = 0;

cancelAnimationFrame(animationId);

animationId = requestAnimationFrame(gameLoop);

}

function togglePause() {

if (running) {

    running = false;
    paused = true;

    cancelAnimationFrame(animationId);

    overlayTitle.textContent = "GAME PAUSED";
    overlayMessage.textContent = "Press resume to continue.";

    startBtn.textContent = "RESUME GAME";

    overlay.style.display = "flex";

    pauseBtn.textContent = "▶ RESUME";

} else if (paused) {

    startGame();

}

}

// BACKGROUND

function drawBackground() {

const gradient = ctx.createLinearGradient(0, 0, 0, 520);

gradient.addColorStop(0, "#684b4d");
gradient.addColorStop(1, "#35252f");

ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 900, 520);

ctx.fillStyle = "#9b7049";

ctx.fillRect(0, 55, 900, 15);
ctx.fillRect(0, 475, 900, 18);

ctx.fillStyle = "#64432f";
ctx.fillRect(0, 490, 900, 30);

ctx.fillStyle = "#e8c18b";
ctx.font = "bold 22px Arial";

ctx.fillText("THE TAPESTRY WEAVING LOFT", 280, 35);

for (let i = 0; i < 13; i++) {

    ctx.strokeStyle = "rgba(240,210,160,0.18)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(i * 75, 80);
    ctx.lineTo(i * 75, 465);
    ctx.stroke();

}

}

// BOBBINS

function drawBobbins() {

bobbins.forEach((bobbin, index) => {

    ctx.beginPath();

    ctx.arc(
        bobbin.x,
        bobbin.y,
        bobbin.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#d49a52";
    ctx.fill();

    ctx.strokeStyle = "#ffe0a1";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();

    ctx.arc(
        bobbin.x,
        bobbin.y,
        12,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#6a3c37";
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "bold 13px Arial";

    ctx.fillText(
        "B" + (index + 1),
        bobbin.x - 8,
        bobbin.y + 5
    );

});

}

// SHUTTLE

function drawShuttle() {

ctx.save();

ctx.translate(shuttle.x, shuttle.y);

ctx.fillStyle = "#e2ad62";

ctx.beginPath();

ctx.moveTo(-35, 0);
ctx.lineTo(-20, -19);
ctx.lineTo(25, -19);
ctx.lineTo(38, 0);
ctx.lineTo(25, 19);
ctx.lineTo(-20, 19);

ctx.closePath();
ctx.fill();

ctx.strokeStyle = "#fff0bf";
ctx.lineWidth = 3;
ctx.stroke();

ctx.fillStyle = "#744633";
ctx.fillRect(-13, -6, 27, 12);

ctx.restore();

}

// THREAD

function drawThread() {

if (thread.length < 2) return;

ctx.beginPath();

ctx.moveTo(thread[0].x, thread[0].y);

for (let point of thread) {
    ctx.lineTo(point.x, point.y);
}

ctx.strokeStyle = "#f4d3a0";
ctx.lineWidth = 5;
ctx.lineCap = "round";

ctx.stroke();

}

// BARRIERS

function drawBarriers() {

const color = colors[barrierPhase];

ctx.fillStyle = color;
ctx.globalAlpha = 0.25;

ctx.fillRect(90, 110, 720, 22);

ctx.globalAlpha = 1;

ctx.strokeStyle = color;
ctx.lineWidth = 4;

ctx.strokeRect(90, 110, 720, 22);

ctx.fillStyle = color;
ctx.font = "bold 18px Arial";

ctx.fillText(
    ["RED - DANGER", "AMBER - SLOW", "CYAN - SAFE"][barrierPhase],
    370,
    100
);

}

// OBSTACLES

function drawObstacles() {

obstacles.forEach(obstacle => {

    ctx.beginPath();

    ctx.moveTo(obstacle.x - 45, obstacle.y);

    ctx.bezierCurveTo(
        obstacle.x - 20,
        obstacle.y - 25,
        obstacle.x + 20,
        obstacle.y + 25,
        obstacle.x + 45,
        obstacle.y
    );

    ctx.strokeStyle = "#e8c6a2";
    ctx.lineWidth = 6;

    ctx.stroke();

    ctx.strokeStyle = "#9b4e52";
    ctx.lineWidth = 2;

    ctx.stroke();

});

}

// PARTICLES

function createParticles(x, y) {

for (let i = 0; i < 5; i++) {

    particles.push({
        x: x + Math.random() * 20 - 10,
        y: y + Math.random() * 20 - 10,
        life: 25
    });

}

}

function drawParticles() {

particles.forEach(p => {

    ctx.globalAlpha = p.life / 25;

    ctx.fillStyle = "#f8d68a";

    ctx.beginPath();

    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);

    ctx.fill();

    ctx.globalAlpha = 1;

});

}

function draw() {

drawBackground();
drawBarriers();
drawThread();
drawBobbins();
drawObstacles();
drawShuttle();
drawParticles();

}

// WIND THREAD

function windThread() {

if (!running || windCooldown > 0) return;

windCooldown = 12;

const cost =
    barrierPhase === 0 ? 3 :
    barrierPhase === 1 ? 2.5 : 1.5;

spool = Math.max(0, spool - cost);

thread.push({
    x: shuttle.x,
    y: shuttle.y
});

if (thread.length > 8) {
    thread.shift();
}

shuttle.x += shuttle.x < 450 ? -18 : 18;

if (shuttle.x < 100 || shuttle.x > 800) {
    shuttle.x = 450;
}

createParticles(shuttle.x, shuttle.y);

if (spool <= 0) {
    updateHUD();
    loseGame();
    return;
}

if (thread.length >= 8) {

    seams++;
    score += 100;

    thread = [];
    shuttle.x = 450;

    gameStatus.textContent = "Great! Seam completed!";

    if (score > best) {

        best = score;

        localStorage.setItem(
            "loomBobbinBestScore",
            String(best)
        );

    }

    if (seams >= targetSeams) {

        if (level === 1) {
            levelComplete();
        } else {
            winGame();
        }

    }

}

updateHUD();

}

// UPDATE

function update(delta) {

if (!running) return;

const speedMultiplier = barrierPhase === 1 ? 0.55 : 1;

if (moveLeft) {
    shuttle.x -= shuttle.speed * delta * speedMultiplier;
}

if (moveRight) {
    shuttle.x += shuttle.speed * delta * speedMultiplier;
}

shuttle.x = Math.max(70, Math.min(830, shuttle.x));

phaseTimer += delta;

if (phaseTimer >= 180) {

    barrierPhase = (barrierPhase + 1) % 3;

    phaseTimer = 0;

}

windCooldown = Math.max(0, windCooldown - delta);

obstacles.forEach(obstacle => {

    obstacle.x += obstacle.speed * delta;

    if (obstacle.x > 850 || obstacle.x < 50) {
        obstacle.speed *= -1;
    }

    const collision =
        Math.abs(shuttle.x - obstacle.x) < 60 &&
        Math.abs(shuttle.y - obstacle.y) < 30;

    if (collision) {
        spool -= 0.15 * delta;
        gameStatus.textContent = "Careful! Tangled thread detected!";
    }

});

particles.forEach(p => {
    p.life -= delta;
    p.y -= delta;
});

particles = particles.filter(p => p.life > 0);

spool -= (level === 1 ? 0.012 : 0.018) * delta;

if (spool <= 0) {

    spool = 0;
    loseGame();

}

updateHUD();

}

// GAME LOOP

function gameLoop(timestamp) {

if (!running) return;

const delta = lastTime
    ? Math.min((timestamp - lastTime) / 16.67, 2)
    : 1;

lastTime = timestamp;

update(delta);
draw();

if (running) {
    animationId = requestAnimationFrame(gameLoop);
}

}

// LEVEL COMPLETE

function levelComplete() {

running = false;

pauseBtn.disabled = true;
nextBtn.disabled = false;

overlayTitle.textContent = "LEVEL 1 COMPLETED!";

overlayMessage.textContent =
    "Excellent weaving! You completed all 5 seams.";

startBtn.textContent = "CONTINUE";

overlay.style.display = "flex";

gameStatus.textContent = "Level 1 completed!";

}

// WIN

function winGame() {

running = false;
gameEnded = true;

pauseBtn.disabled = true;
nextBtn.disabled = true;

overlayTitle.textContent = "🏆 YOU WIN!";

overlayMessage.textContent =
    "You mastered Loom Bobbin! Final score: " + score;

startBtn.textContent = "PLAY AGAIN";

overlay.style.display = "flex";

gameStatus.textContent = "Congratulations! You won!";

}

// GAME OVER

function loseGame() {

running = false;
gameEnded = true;

cancelAnimationFrame(animationId);

pauseBtn.disabled = true;
nextBtn.disabled = true;

overlayTitle.textContent = "GAME OVER";

overlayMessage.textContent =
    "Your spool is empty! Final score: " + score;

startBtn.textContent = "RESTART GAME";

overlay.style.display = "flex";

gameStatus.textContent = "Game over! Try again.";

}

// KEYBOARD

document.addEventListener("keydown", e => {

if (e.code === "ArrowLeft") {
    e.preventDefault();
    moveLeft = true;
}

if (e.code === "ArrowRight") {
    e.preventDefault();
    moveRight = true;
}

if (e.code === "Space") {
    e.preventDefault();
    windThread();
}

if (e.code === "KeyP" && !e.repeat) {
    togglePause();
}

});

document.addEventListener("keyup", e => {

if (e.code === "ArrowLeft") moveLeft = false;

if (e.code === "ArrowRight") moveRight = false;

});

// BUTTON CONTROLS

function setupMovement(id, direction) {

const button = $(id);

button.addEventListener("pointerdown", e => {

    e.preventDefault();

    if (direction === "left") moveLeft = true;
    else moveRight = true;

});

["pointerup", "pointercancel", "pointerleave"].forEach(event => {

    button.addEventListener(event, () => {

        if (direction === "left") moveLeft = false;
        else moveRight = false;

    });

});

}

setupMovement("leftBtn", "left");
setupMovement("rightBtn", "right");

$("windBtn").addEventListener("click", windThread);

pauseBtn.addEventListener("click", togglePause);

$("restartBtn").addEventListener("click", () => {

level = 1;
score = 0;

resetLevel();

});

nextBtn.addEventListener("click", () => {

if (level === 1 && !running && !gameEnded) {

    level = 2;
    resetLevel();

}

});

startBtn.addEventListener("click", () => {

if (level === 1 && seams >= targetSeams) {

    level = 2;
    resetLevel();
    startGame();

} else if (gameEnded) {

    level = 1;
    score = 0;

    resetLevel();
    startGame();

} else {

    startGame();

}

});

// CANVAS CLICK

canvas.addEventListener("click", windThread);

// INITIAL SCREEN

resetLevel();