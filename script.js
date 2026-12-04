
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const scoreText = document.getElementById("score");
const bestScoreText = document.getElementById("bestScore");
const spoolText = document.getElementById("spool");
const seamsText = document.getElementById("seams");
const spoolFill = document.getElementById("spoolFill");
const seamFill = document.getElementById("seamFill");
const gameStatus = document.getElementById("gameStatus");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let level = 1;
let score = 0;
const storedBestScore = Number(localStorage.getItem("loomBobbinBestScore"));
let bestScore = Number.isFinite(storedBestScore) ? storedBestScore : 0;
let spool = 100;
let seams = 0;
let targetSeams = 5;

let running = false;
let paused = false;
let gameEnded = false;
let animationId = null;
let startAction = startGame;

let shuttle = {
    x: 450,
    y: 350,
    radius: 24,
    speed: 5
};

let bobbins = [
    { x: 280, y: 350, radius: 27 },
    { x: 620, y: 350, radius: 27 }
];

let thread = [];
let obstacles = [];
let particles = [];

let barrierPhase = 0;
let phaseTimer = 0;
let windCooldown = 0;
let moveLeft = false;
let moveRight = false;
let lastTime = 0;

const colors = ["#ef5555", "#f0ad45", "#48d9dc"];

function resetGame() {
    level = 1;
    score = 0;
    setupLevel();
}

function setupLevel() {
    running = false;
    paused = false;
    gameEnded = false;
    pauseBtn.disabled = true;

    spool = 100;
    seams = 0;
    shuttle.x = 450;

    thread = [];
    particles = [];
    obstacles = [];

    barrierPhase = 0;
    phaseTimer = 0;
    windCooldown = 0;
    moveLeft = false;
    moveRight = false;

    if (level === 1) {
        targetSeams = 5;
    } else {
        targetSeams = 8;

        for (let i = 0; i < 5; i++) {
            obstacles.push({
                x: 120 + i * 150,
                y: 180 + Math.random() * 100,
                width: 90,
                height: 15,
                speed: 1.5 + Math.random() * 2
            });
        }
    }

    updateHUD();
    draw();

    overlay.style.display = "flex";
    overlayTitle.textContent = "LEVEL " + level;
    overlayMessage.textContent =
        level === 1
        ? "Welcome to the weaving loft! Complete 5 seams."
        : "Final challenge! Avoid tangled warp threads and complete 8 seams.";

    startBtn.textContent = "START LEVEL " + level;
    startAction = startGame;
    gameStatus.textContent = "Complete " + targetSeams + " seams to finish this level.";
}

function updateHUD() {
    levelText.textContent = level;
    scoreText.textContent = score;
    bestScoreText.textContent = bestScore;
    spoolText.textContent = Math.ceil(spool);
    seamsText.textContent = seams + "/" + targetSeams;

    spoolFill.style.width = spool + "%";
    spoolFill.parentElement.setAttribute("aria-valuenow", Math.round(spool));
    seamFill.style.width = (seams / targetSeams) * 100 + "%";
    seamFill.parentElement.setAttribute("aria-valuemax", targetSeams);
    seamFill.parentElement.setAttribute("aria-valuenow", seams);

    if (spool > 50) {
        spoolFill.style.background = "#55d68b";
    } else if (spool > 25) {
        spoolFill.style.background = "#f0ad45";
    } else {
        spoolFill.style.background = "#ef5555";
    }
}

function startGame() {
    if (gameEnded) return;

    paused = false;
    running = true;
    lastTime = 0;
    overlay.style.display = "none";
    pauseBtn.disabled = false;
    pauseBtn.textContent = "Ⅱ PAUSE";

    cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(gameLoop);
}

function togglePause() {
    if (running) {
        running = false;
        paused = true;
        cancelAnimationFrame(animationId);
        overlayTitle.textContent = "GAME PAUSED";
        overlayMessage.textContent = "Take a breather. Resume when you are ready.";
        startBtn.textContent = "RESUME GAME";
        overlay.style.display = "flex";
        pauseBtn.textContent = "▶ RESUME";
        return;
    }

    if (paused) startGame();
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, 520);
    gradient.addColorStop(0, "#684b4d");
    gradient.addColorStop(1, "#35252f");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 520);

    // Wooden beams
    ctx.fillStyle = "#9b7049";
    ctx.fillRect(0, 55, 900, 15);
    ctx.fillRect(0, 475, 900, 18);

    // Ceiling decorations
    for (let i = 0; i < 9; i++) {
        ctx.fillStyle = "#d5a85f";
        ctx.fillRect(i * 110 + 20, 20, 5, 40);
    }

    // Floor
    ctx.fillStyle = "#64432f";
    ctx.fillRect(0, 490, 900, 30);

    ctx.fillStyle = "#e8c18b";
    ctx.font = "bold 22px Arial";
    ctx.fillText("THE TAPESTRY WEAVING LOFT", 280, 35);

    // Decorative warp threads
    for (let i = 0; i < 13; i++) {
        ctx.strokeStyle = "rgba(240,210,160,0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(i * 75, 80);
        ctx.lineTo(i * 75, 465);
        ctx.stroke();
    }
}

function drawBobbins() {
    bobbins.forEach((bobbin, index) => {
        ctx.beginPath();
        ctx.arc(bobbin.x, bobbin.y, bobbin.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#d49a52";
        ctx.fill();

        ctx.strokeStyle = "#ffe0a1";
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bobbin.x, bobbin.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = "#6a3c37";
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.font = "bold 13px Arial";
        ctx.fillText("B" + (index + 1), bobbin.x - 8, bobbin.y + 5);
    });
}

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

function drawThread() {
    if (thread.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(thread[0].x, thread[0].y);

    for (let i = 1; i < thread.length; i++) {
        ctx.lineTo(thread[i].x, thread[i].y);
    }

    ctx.strokeStyle = "#f4d3a0";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.stroke();

    thread.forEach(point => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff0c2";
        ctx.fill();
    });
}

function drawBarriers() {
    const color = colors[barrierPhase];

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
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

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.save();

        ctx.translate(obstacle.x, obstacle.y);
        ctx.rotate(-0.08);

        ctx.strokeStyle = "#e8c6a2";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-obstacle.width / 2, 0);
        ctx.bezierCurveTo(
            -20, -25,
            20, 25,
            obstacle.width / 2, 0
        );
        ctx.stroke();

        ctx.strokeStyle = "#9b4e52";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    });
}

function drawParticles() {
    particles.forEach(particle => {
        ctx.globalAlpha = particle.life / 30;
        ctx.fillStyle = "#f8d68a";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 4, 0, Math.PI * 2);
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

function windThread() {
    if (!running || windCooldown > 0) return;

    windCooldown = 12;

    // Wind direction and thread movement
    const direction = shuttle.x < 450 ? -1 : 1;

    const point = {
        x: shuttle.x,
        y: shuttle.y
    };

    thread.push(point);

    if (thread.length > 35) {
        thread.shift();
    }

    // Wind costs spool
    let cost = 1.5;

    if (barrierPhase === 1) cost = 2.5;

    spool = Math.max(0, spool - cost - (barrierPhase === 0 ? 1.5 : 0));
    if (spool === 0) {
        updateHUD();
        loseGame();
        return;
    }

    // Move shuttle toward bobbin
    shuttle.x += direction * 18;

    if (shuttle.x < 100 || shuttle.x > 800) {
        shuttle.x = 450;
    }

    createParticles(shuttle.x, shuttle.y);

    // Check if a seam is completed
    if (thread.length >= 8) {
        const success = Math.random() > 0.18;

        if (success) {
            seams++;
            score += 100;
            gameStatus.textContent = "Seam complete! Keep weaving.";
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem("loomBobbinBestScore", String(bestScore));
            }

            thread = [];

            shuttle.x = 450;

            if (seams >= targetSeams) {
                if (level === 1) {
                    levelComplete();
                } else {
                    winGame();
                }
            }
        } else {
            thread = [];
            shuttle.x = 450;
            gameStatus.textContent = "The thread slipped. Wind again to start a new seam.";
        }
    }

    updateHUD();
}

function createParticles(x, y) {
    if (reducedMotion) return;

    for (let i = 0; i < 6; i++) {
        particles.push({
            x: x + Math.random() * 20 - 10,
            y: y + Math.random() * 20 - 10,
            life: 30
        });
    }
}

function updateObstacles(delta) {
    obstacles.forEach(obstacle => {
        obstacle.x += obstacle.speed * delta;

        if (obstacle.x > 850 || obstacle.x < 50) {
            obstacle.speed *= -1;
        }

        const collision =
            shuttle.x + 30 > obstacle.x - obstacle.width / 2 &&
            shuttle.x - 30 < obstacle.x + obstacle.width / 2 &&
            Math.abs(shuttle.y - obstacle.y) < 25;

        if (collision) {
            spool -= 0.08 * delta;
        }
    });
}

function update(delta) {
    if (!running) return;

    if (moveLeft) {
        shuttle.x -= shuttle.speed * delta;
    }

    if (moveRight) {
        shuttle.x += shuttle.speed * delta;
    }

    shuttle.x = Math.max(70, Math.min(830, shuttle.x));

    phaseTimer += delta;

    if (phaseTimer > 180) {
        barrierPhase = (barrierPhase + 1) % 3;
        phaseTimer = 0;
    }

    windCooldown = Math.max(0, windCooldown - delta);

    updateObstacles(delta);

    particles.forEach(particle => {
        particle.life -= delta;
        particle.y -= delta;
    });

    particles = particles.filter(p => p.life > 0);

    // Gradually consume spool
    spool -= (level === 1 ? 0.015 : 0.025) * delta;

    if (spool <= 0) {
        spool = 0;
        loseGame();
    }

    updateHUD();
}

function gameLoop(timestamp) {
    if (!running) return;

    const delta = lastTime ? Math.min((timestamp - lastTime) / 16.67, 2) : 1;
    lastTime = timestamp;

    update(delta);
    draw();

    animationId = requestAnimationFrame(gameLoop);
}

function levelComplete() {
    running = false;
    pauseBtn.disabled = true;

    overlay.style.display = "flex";
    overlayTitle.textContent = "LEVEL COMPLETED!";
    overlayMessage.textContent =
        "Excellent weaving! You completed all the seam patterns.";

    startBtn.textContent = "PLAY LEVEL 2";

    startAction = () => {
        level = 2;
        setupLevel();
        startGame();
    };
}

function winGame() {
    running = false;
    gameEnded = true;
    pauseBtn.disabled = true;

    overlay.style.display = "flex";
    overlayTitle.textContent = "🏆 YOU WIN!";
    overlayMessage.textContent =
        "You mastered the Loom Bobbin adventure! Final score: " + score;

    startBtn.textContent = "PLAY AGAIN";
    startAction = () => {
        resetGame();
        startGame();
    };
}

function loseGame() {
    running = false;
    gameEnded = true;
    pauseBtn.disabled = true;

    overlay.style.display = "flex";
    overlayTitle.textContent = "GAME OVER";
    overlayMessage.textContent =
        "Your spool is empty! Final score: " + score;

    startBtn.textContent = "RESTART GAME";

    startAction = () => {
        resetGame();
        startGame();
    };
}

// Keyboard controls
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

    if (e.code === "KeyP" && !e.repeat) togglePause();
});

document.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft") moveLeft = false;
    if (e.code === "ArrowRight") moveRight = false;
});

// Mouse and button controls
canvas.addEventListener("click", () => {
    windThread();
});

[
    { id: "leftBtn", direction: "left" },
    { id: "rightBtn", direction: "right" }
].forEach(({ id, direction }) => {
    const button = document.getElementById(id);
    const setMoving = moving => {
        if (direction === "left") moveLeft = moving;
        else moveRight = moving;
    };

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        setMoving(true);
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(eventName => {
        button.addEventListener(eventName, () => setMoving(false));
    });
});

document.getElementById("windBtn").addEventListener("click", windThread);
pauseBtn.addEventListener("click", togglePause);
document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) togglePause();
});
window.addEventListener("blur", () => {
    moveLeft = false;
    moveRight = false;
    if (running) togglePause();
});

document.getElementById("restartBtn").addEventListener("click", () => {
    resetGame();
});

document.getElementById("nextBtn").addEventListener("click", () => {
    if (level === 1 && !gameEnded) {
        level = 2;
        setupLevel();
    }
});

startBtn.addEventListener("click", () => startAction());

// Initial screen
setupLevel();
