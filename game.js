// =========================
// CONFIG INICIAL
// =========================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const menu = document.getElementById("menu");
const startBtn = document.getElementById("startBtn");
const hud = document.getElementById("hud");

const lifeText = document.getElementById("life");
const moneyText = document.getElementById("money");
const scoreText = document.getElementById("score");

const gameOverScreen = document.getElementById("gameOverScreen");
const finalScoreText = document.getElementById("finalScore");
const rankingList = document.getElementById("rankingList");
const resetBtn = document.getElementById("resetBtn");

const shotSound = new Audio("shot.wav");
const hitSound = new Audio("hit.wav");
const bossMusic = new Audio("boss.mp3");
bossMusic.loop = true;
bossMusic.volume = 0.6;

const playerImg = new Image();
playerImg.src = "john.png";

const zombieImg = new Image();
zombieImg.src = "zombie.png";

const bossImg = new Image();
bossImg.src = "boss.png";

// =========================
// VARIÁVEIS
// =========================

let gameRunning = true;
let wallY = canvas.height / 2 + 50;
let mouse = { x: canvas.width/2, y: canvas.height/2 };

let player = {
    x: canvas.width / 2,
    y: canvas.height - 120,
    width: 60,
    height: 90,
    speed: 10,
    life: 100,
    angle: 0
};

let bullets = [];
let zombies = [];
let currentBoss = null;

let level = 1;
let zombieSpeed = 1;
let spawnRate = 2000;
let bulletSpeed = 20;

let money = 0;
let score = 0;

let lastSpawn = 0;
let lastShot = 0;

let damageFlash = 0;
let screenShake = 0;
let bossShake = 0;

let keys = {};

// =========================
// CONTROLES
// =========================

window.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

canvas.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

canvas.addEventListener("click", shoot);

startBtn.onclick = () => {
    menu.style.display = "none";
    canvas.style.display = "block";
    hud.style.display = "block";
    canvas.style.cursor = "none";
    gameLoop();
};

// =========================
// TIRO
// =========================

function shoot() {

    let fireRate = 200 - Math.floor(level / 5) * 20;
    if (fireRate < 60) fireRate = 60;

    const now = Date.now();
    if (now - lastShot > fireRate) {

        let dx = mouse.x - (player.x + player.width/2);
        let dy = mouse.y - (player.y + player.height/2);
        let angle = Math.atan2(dy, dx);

        bullets.push({
            x: player.x + player.width/2,
            y: player.y + player.height/2,
            dx: Math.cos(angle),
            dy: Math.sin(angle),
            speed: bulletSpeed,
            size: 6
        });

        shotSound.currentTime = 0;
        shotSound.play();
        lastShot = now;
    }
}

// =========================
// SPAWN
// =========================

function spawnZombie(isBoss = false) {

    let zombie = {
        x: Math.random() * (canvas.width - 60),
        y: -100,
        width: isBoss ? 150 : 60,
        height: isBoss ? 200 : 90,
        speed: isBoss ? zombieSpeed * 0.6 : zombieSpeed,
        life: isBoss ? 5 : 1,
        maxLife: isBoss ? 5 : 1,
        boss: isBoss
    };

    if (isBoss) {
    currentBoss = zombie;
    bossMusic.currentTime = 0;
    bossMusic.play();
    }
    zombies.push(zombie);
}

// =========================
// UPDATE
// =========================

function update() {

    if ((keys["arrowleft"] || keys["a"]) && player.x > 0)
        player.x -= player.speed;

    if ((keys["arrowright"] || keys["d"]) && player.x < canvas.width - player.width)
        player.x += player.speed;

    if ((keys["arrowup"] || keys["w"]) && player.y > wallY)
        player.y -= player.speed;

    if ((keys["arrowdown"] || keys["s"]) && player.y < canvas.height - player.height)
        player.y += player.speed;

    let dx = mouse.x - (player.x + player.width/2);
    let dy = mouse.y - (player.y + player.height/2);
    player.angle = Math.atan2(dy, dx);

    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.x += b.dx * b.speed;
        b.y += b.dy * b.speed;

        if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height)
            bullets.splice(i, 1);
    }

    for (let zi = zombies.length - 1; zi >= 0; zi--) {

        let z = zombies[zi];
        z.y += z.speed;

        for (let bi = bullets.length - 1; bi >= 0; bi--) {

            let b = bullets[bi];

            if (
                b.x > z.x &&
                b.x < z.x + z.width &&
                b.y > z.y &&
                b.y < z.y + z.height
            ) {
                z.life--;
                bullets.splice(bi, 1);

                if (z.boss) bossShake = 8;

                if (z.life <= 0) {

                    if (z.boss) {
                    currentBoss = null;
                    bossMusic.pause();
                    bossMusic.currentTime = 0;
                    }

                    zombies.splice(zi, 1);
                    hitSound.currentTime = 0;
                    hitSound.play();

                    score += z.boss ? 300 : 10;
                    money += z.boss ? 300 : 10;
                    break;
                }
            }
        }

        if (z && z.y + z.height > player.y) {
            player.life -= z.boss ? 30 : 10;
            zombies.splice(zi, 1);
            damageFlash = 10;
            screenShake = 10;
        }
    }

    if (player.life <= 0 && gameRunning) {
        gameOver();
    }

    if (Date.now() - lastSpawn > spawnRate) {
        spawnZombie();
        lastSpawn = Date.now();
    }

    if (damageFlash > 0) damageFlash--;
    if (screenShake > 0) screenShake--;
    if (bossShake > 0) bossShake--;

    lifeText.innerText = player.life;
    moneyText.innerText = money;
    scoreText.innerText = score;
}

// =========================
// DRAW
// =========================

function draw() {

    let shakeX = screenShake > 0 ? (Math.random() - 0.5) * 8 : 0;
    let shakeY = screenShake > 0 ? (Math.random() - 0.5) * 8 : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(player.x + player.width/2, player.y + player.height/2);
    ctx.rotate(player.angle);
    ctx.drawImage(playerImg, -player.width/2, -player.height/2, player.width, player.height);
    ctx.restore();

    bullets.forEach(b => {
        ctx.fillStyle = "yellow";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI*2);
        ctx.fill();
    });

    zombies.forEach(z => {

    let offsetX = 0;
    let offsetY = 0;

    if (z.boss && bossShake > 0) {
        offsetX = (Math.random() - 0.5) * 10;
        offsetY = (Math.random() - 0.5) * 10;
    }

    if (z.boss) {
        ctx.drawImage(
            bossImg,
            z.x + offsetX,
            z.y + offsetY,
            z.width,
            z.height
        );
    } else {
        ctx.drawImage(
            zombieImg,
            z.x + offsetX,
            z.y + offsetY,
            z.width,
            z.height
        );
    }

});

    ctx.restore();

    if (damageFlash > 0) {
        ctx.fillStyle = "rgba(255,0,0,0.3)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // MIRA
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 15, 0, Math.PI*2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mouse.x - 20, mouse.y);
    ctx.lineTo(mouse.x + 20, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 20);
    ctx.lineTo(mouse.x, mouse.y + 20);
    ctx.stroke();

    // =====================
    // BARRA DO BOSS
    // =====================

    if (currentBoss) {

        let barWidth = 500;
        let barHeight = 25;
        let x = canvas.width / 2 - barWidth / 2;
        let y = 30;

        ctx.fillStyle = "black";
        ctx.fillRect(x - 4, y - 4, barWidth + 8, barHeight + 8);

        let lifePercent = currentBoss.life / currentBoss.maxLife;

        if (lifePercent > 0.5) {
            ctx.fillStyle = "red";
        } 
        else if (lifePercent > 0.3) {
            ctx.fillStyle = "orange";
        } 
        else {
            ctx.fillStyle = (Math.floor(Date.now() / 150) % 2 === 0) ? "red" : "darkred";
        }

        ctx.fillRect(
            x,
            y,
            lifePercent * barWidth,
            barHeight
        );

        ctx.fillStyle = "white";
        ctx.font = "18px Arial";
        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        ctx.font = "bold 22px Arial";
        ctx.textAlign = "center";
        ctx.fillText("CHEFÃO", canvas.width / 2, y - 12);
    }
}

// =========================
// LEVEL
// =========================

function levelUp() {
    level++;
    zombieSpeed += 0.4;
    spawnRate *= 0.92;

    if (level % 5 === 0) {
        spawnZombie(true);
    }
}

setInterval(levelUp, 15000);

// =========================
// GAME OVER
// =========================

function saveRanking(score) {
    let ranking = JSON.parse(localStorage.getItem("ranking")) || [];
    ranking.push(score);
    ranking.sort((a, b) => b - a);
    ranking = ranking.slice(0, 3);
    localStorage.setItem("ranking", JSON.stringify(ranking));
}

function gameOver() {

    gameRunning = false;

    saveRanking(score);

    finalScoreText.innerText = score;

    let ranking = JSON.parse(localStorage.getItem("ranking")) || [];
    rankingList.innerHTML = "";

    ranking.forEach((s, index) => {
        let li = document.createElement("li");
        li.innerText = (index+1) + "º - " + s;
        rankingList.appendChild(li);
    });

    gameOverScreen.style.display = "flex";
}

resetBtn.onclick = () => {
    location.reload();
};

// =========================
// LOOP
// =========================

function gameLoop() {
    if (!gameRunning) return;
    update();
    draw();
    requestAnimationFrame(gameLoop);
}