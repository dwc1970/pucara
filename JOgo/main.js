const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let player = createPlayer(canvas);
let oceanY = 0, score = 0;
let islands = [], myMissiles = [], enemyMissiles = [], enemies = [], explosions = [], keys = {};
let isTouching = false;

// --- CONTROLES HÍBRIDOS ---
window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Space' && player.lives > 0) fireMissile();
});
window.addEventListener('keyup', e => keys[e.code] = false);

canvas.addEventListener('touchstart', e => { isTouching = true; handleTouch(e); }, { passive: false });
canvas.addEventListener('touchmove', e => { if (isTouching) handleTouch(e); e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchend', () => isTouching = false);

function handleTouch(e) {
    const touch = e.touches[0];
    player.x = touch.clientX - player.w / 2;
    player.y = touch.clientY - player.h / 2;
    if (player.x < 0) player.x = 0;
    if (player.x > canvas.width - player.w) player.x = canvas.width - player.w;
    if (player.y < 0) player.y = 0;
    if (player.y > canvas.height - player.h) player.y = canvas.height - player.h;
}

function fireMissile() {
    if (player.lives > 0) {
        myMissiles.push({ x: player.x + 25, y: player.y + 40, w: 20, h: 60, speed: 12 });
        myMissiles.push({ x: player.x + player.w - 45, y: player.y + 40, w: 20, h: 60, speed: 12 });
    }
}

// --- ACTUALIZACIÓN ---
function update() {
    if (player.lives <= 0) return;
    if (isTouching && Date.now() % 20 === 0) fireMissile();

    oceanY = (oceanY + 2) % canvas.height;

    if (keys['ArrowLeft'] && player.x > 0) player.x -= player.speed;
    if (keys['ArrowRight'] && player.x < canvas.width - player.w) player.x += player.speed;
    if (keys['ArrowUp'] && player.y > 0) player.y -= player.speed;
    if (keys['ArrowDown'] && player.y < canvas.height - player.h) player.y += player.speed;

    if (player.health <= 0) { player.lives--; player.health = 100; }

    myMissiles.forEach((m, i) => { m.y -= m.speed; if (m.y < -100) myMissiles.splice(i, 1); });
    
    enemies.forEach((en, i) => {
        en.y += en.speed;
        if (Date.now() - en.lastShot > 1000) {
            enemyMissiles.push({ x: en.x + en.w/2 - 10, y: en.y + en.h - 20, w: 22, h: 50, speed: 6 });
            en.lastShot = Date.now();
        }
        if (checkCollision(en, player)) { 
            player.health -= 40; 
            explosions.push({x: en.x, y: en.y, frame: 0, lastUpdate: Date.now()}); 
            enemies.splice(i, 1); 
        }
        myMissiles.forEach((m, mi) => {
            if (checkCollision(m, en, 0)) { 
                explosions.push({x: en.x, y: en.y, frame: 0, lastUpdate: Date.now()}); 
                enemies.splice(i, 1); myMissiles.splice(mi, 1); score += 100; 
            }
        });
        if (en.y > canvas.height + 200) enemies.splice(i, 1);
    });

    enemyMissiles.forEach((em, i) => {
        em.y += em.speed;
        if (checkCollision(em, player, 25)) { 
            player.health -= 20; enemyMissiles.splice(i, 1); 
            explosions.push({x: player.x + 40, y: player.y + 40, frame: 0, lastUpdate: Date.now()}); 
        }
        if (em.y > canvas.height) enemyMissiles.splice(i, 1);
    });

    islands.forEach((isla, i) => { isla.y += 2; if (isla.y > canvas.height + 500) islands.splice(i, 1); });

    explosions.forEach((exp, i) => {
        if (Date.now() - exp.lastUpdate > 50) {
            exp.frame++; exp.lastUpdate = Date.now();
            if(exp.frame > 8) explosions.splice(i, 1);
        }
    });
}

// --- DIBUJO ---
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (assets.mar2 && assets.mar2.complete) {
        ctx.drawImage(assets.mar2, 0, oceanY, canvas.width, canvas.height);
        ctx.drawImage(assets.mar2, 0, oceanY - canvas.height, canvas.width, canvas.height);
    }
    islands.forEach(isla => ctx.drawImage(isla.img, isla.x, isla.y, isla.w, isla.h));
    [...enemies, player].forEach(e => {
        if (player.lives <= 0 && e === player) return;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 15; 
        ctx.shadowOffsetX = 20; ctx.shadowOffsetY = 20;
        let img = (e === player) ? assets.pucara : assets.Harrier;
        if (img && img.complete) ctx.drawImage(img, e.x, e.y, e.w, e.h);
        ctx.restore();
    });
    myMissiles.forEach(m => ctx.drawImage(assets.misil, m.x, m.y, m.w, m.h));
    enemyMissiles.forEach(em => ctx.drawImage(assets.misilenemigo, em.x, em.y, em.w, em.h));
    explosions.forEach(exp => {
        let n = `regularExplosion00${exp.frame}`;
        if (assets[n] && assets[n].complete) ctx.drawImage(assets[n], exp.x, exp.y, 120, 120);
    });
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(20, 20, 250, 30);
    ctx.fillStyle = player.health > 30 ? "#00FF00" : "#FF0000";
    ctx.fillRect(20, 20, (Math.max(0, player.health) / 100) * 250, 30);
    ctx.fillStyle = "white"; ctx.font = "bold 16px Arial"; ctx.textAlign = "center";
    ctx.fillText(`${Math.floor(player.health)}%`, 145, 42);
    ctx.textAlign = "left"; ctx.fillText(`VIDAS: ${player.lives}`, 20, 75);
    ctx.textAlign = "right"; ctx.fillText(`PUNTOS: ${score}`, canvas.width - 20, 45);
    if (player.lives <= 0) {
        ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "red"; ctx.textAlign = "center"; ctx.font = "bold 60px Arial";
        ctx.fillText("MISIÓN FALLIDA", canvas.width / 2, canvas.height / 2);
    }
}

function animate() { update(); draw(); requestAnimationFrame(animate); }

loadAssets(() => {
    setInterval(() => spawnIsland(islands, canvas), 5000);
    setInterval(() => spawnHarrier(enemies, canvas), 1200);
    animate();
});