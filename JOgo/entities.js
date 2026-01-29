function createPlayer(canvas) {
    return {
        x: canvas.width / 2 - 75,
        y: canvas.height - 200,
        w: 150, h: 150,
        speed: 9,
        health: 100,
        maxHealth: 100,
        lives: 3
    };
}

function spawnHarrier(enemies, canvas) {
    enemies.push({
        x: Math.random() * (canvas.width - 150),
        y: -150,
        w: 120, h: 120,
        speed: 2 + Math.random() * 3,
        lastShot: Date.now()
    });
}

function spawnIsland(islands, canvas) {
    const tipos = ['mar1', 'mar5'];
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];
    islands.push({ 
        img: assets[tipo], 
        x: Math.random() * (canvas.width - 400), 
        y: -500, w: 500, h: 400 
    });
}

function checkCollision(obj1, obj2, margin = 30) {
    return (obj1.x < obj2.x + obj2.w - margin &&
            obj1.x + obj1.w > obj2.x + margin &&
            obj1.y < obj2.y + obj2.h - margin &&
            obj1.y + obj1.h > obj2.y + margin);
}