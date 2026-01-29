const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let player = createPlayer(canvas);
let oceanY = 0, score = 0;
let islands = [], myMissiles = [], enemyMissiles = [], enemies = [], explosions = [], keys = {};

// --- CONTROLES ---
window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Space' && player.lives > 0) {
        // Disparo doble del Pucará
        myMissiles.push({ x: player.x + 25, y: player.y + 40, w: 20, h: 60, speed: 12 });
        myMissiles.push({ x: player.x + player.w - 45, y: player.y + 40, w: 20, h: 60, speed: 12 });
    }
});
window.addEventListener('keyup', e => keys[e.code] = false);

// --- LÓGICA DE ACTUALIZACIÓN ---
function update() {
    if (player.lives <= 0) return;
    
    // Movimiento del fondo
    oceanY = (oceanY + 2) % canvas.height;

    // Movimiento del Jugador
    if (keys['ArrowLeft'] && player.x > 0) player.x -= player.speed;
    if (keys['ArrowRight'] && player.x < canvas.width - player.w) player.x += player.speed;
    if (keys['ArrowUp'] && player.y > 0) player.y -= player.speed;
    if (keys['ArrowDown'] && player.y < canvas.height - player.h) player.y += player.speed;

    // Control de salud
    if (player.health <= 0) { 
        player.lives--; 
        player.health = 100; 
    }

    // Proyectiles del jugador
    myMissiles.forEach((m, i) => { 
        m.y -= m.speed; 
        if (m.y < -100) myMissiles.splice(i, 1); 
    });
    
    // Enemigos (Harriers)
    enemies.forEach((en, i) => {
        en.y += en.speed;

        // Disparo enemigo cada 1 segundo
        if (Date.now() - en.lastShot > 1000) {
            enemyMissiles.push({ x: en.x + en.w/2 - 10, y: en.y + en.h - 20, w: 22, h: 50, speed: 6 });
            en.lastShot = Date.now();
        }

        // Colisión Harrier vs Jugador
        if (checkCollision(en, player)) { 
            player.health -= 40; 
            explosions.push({x: en.x, y: en.y, frame: 0, lastUpdate: Date.now()}); 
            enemies.splice(i, 1); 
        }
        
        // Colisión Misil Jugador vs Harrier
        myMissiles.forEach((m, mi) => {
            if (checkCollision(m, en, 0)) { 
                explosions.push({x: en.x, y: en.y, frame: 0, lastUpdate: Date.now()}); 
                enemies.splice(i, 1); 
                myMissiles.splice(mi, 1); 
                score += 100; 
            }
        });

        if (en.y > canvas.height + 200) enemies.splice(i, 1);
    });

    // Proyectiles enemigos
    enemyMissiles.forEach((em, i) => {
        em.y += em.speed;
        if (checkCollision(em, player, 25)) { 
            player.health -= 20; 
            enemyMissiles.splice(i, 1); 
            explosions.push({x: player.x + 40, y: player.y + 40, frame: 0, lastUpdate: Date.now()}); 
        }
        if (em.y > canvas.height) enemyMissiles.splice(i, 1);
    });

    // Islas y decorado
    islands.forEach((isla, i) => { 
        isla.y += 2; 
        if (isla.y > canvas.height + 500) islands.splice(i, 1); 
    });

    // Lógica de animación de explosiones
    explosions.forEach((exp, i) => {
        if (Date.now() - exp.lastUpdate > 50) { // Velocidad de la animación
            exp.frame++;
            exp.lastUpdate = Date.now();
            if(exp.frame > 8) explosions.splice(i, 1); // Eliminar al terminar los 9 frames
        }
    });
}

// --- FUNCIÓN DE DIBUJO ---
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Fondo del mar
    if (assets.mar2 && assets.mar2.complete) {
        ctx.drawImage(assets.mar2, 0, oceanY, canvas.width, canvas.height);
        ctx.drawImage(assets.mar2, 0, oceanY - canvas.height, canvas.width, canvas.height);
    }

    // Islas
    islands.forEach(isla => ctx.drawImage(isla.img, isla.x, isla.y, isla.w, isla.h));

    // Enemigos y Jugador con sombras
    [...enemies, player].forEach(e => {
        if (player.lives <= 0 && e === player) return;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.5)'; 
        ctx.shadowBlur = 15; 
        ctx.shadowOffsetX = 20; 
        ctx.shadowOffsetY = 20;
        
        let img = (e === player) ? assets.pucara : assets.Harrier;
        if (img && img.complete) {
            ctx.drawImage(img, e.x, e.y, e.w, e.h);
        }
        ctx.restore();
    });

    // Proyectiles
    myMissiles.forEach(m => ctx.drawImage(assets.misil, m.x, m.y, m.w, m.h));
    enemyMissiles.forEach(em => ctx.drawImage(assets.misilenemigo, em.x, em.y, em.w, em.h));
    
    // EXPLOSIONES (Dibujando la secuencia regularExplosion000 a 008)
    explosions.forEach(exp => {
        let nombreImg = `regularExplosion00${exp.frame}`;
        if (assets[nombreImg] && assets[nombreImg].complete) {
            ctx.drawImage(assets[nombreImg], exp.x, exp.y, 120, 120);
        }
    });

    // INTERFAZ DE USUARIO (UI)
    // Barra de vida
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(20, 20, 250, 30);
    ctx.fillStyle = player.health > 30 ? "#00FF00" : "#FF0000";
    ctx.fillRect(20, 20, (Math.max(0, player.health) / 100) * 250, 30);
    
    ctx.fillStyle = "white"; ctx.font = "bold 16px Arial"; ctx.textAlign = "center";
    ctx.fillText(`${Math.floor(player.health)}%`, 145, 42);
    
    ctx.textAlign = "left"; ctx.fillText(`VIDAS: ${player.lives}`, 20, 75);
    ctx.textAlign = "right"; ctx.fillText(`PUNTOS: ${score}`, canvas.width - 20, 45);

    // Pantalla de Game Over
    if (player.lives <= 0) {
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "red";
        ctx.textAlign = "center";
        ctx.font = "bold 60px Arial";
        ctx.fillText("MISIÓN FALLIDA", canvas.width / 2, canvas.height / 2);
        ctx.font = "25px Arial";
        ctx.fillStyle = "white";
        ctx.fillText("EL PUCARÁ HA SIDO DERRIBADO", canvas.width / 2, canvas.height / 2 + 60);
    }
}

// Bucle principal
function animate() {
    update();
    draw();
    requestAnimationFrame(animate);
}

// Iniciar el juego tras cargar assets
loadAssets(() => {
    setInterval(() => spawnIsland(islands, canvas), 5000);
    setInterval(() => spawnHarrier(enemies, canvas), 1200);
    animate();
});