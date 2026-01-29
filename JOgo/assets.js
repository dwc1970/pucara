const assets = {};
const imgNames = [
    'pucara', 'Harrier', 'mar1', 'mar2', 'mar5', 'misil', 'misilenemigo',
    // Añadimos las explosiones
    'regularExplosion000', 'regularExplosion001', 'regularExplosion002', 
    'regularExplosion003', 'regularExplosion004', 'regularExplosion005', 
    'regularExplosion006', 'regularExplosion007', 'regularExplosion008'
];
let loadedCount = 0;

function loadAssets(callback) {
    imgNames.forEach(name => {
        assets[name] = new Image();
        // Ajusta esta ruta si tus imágenes están en una carpeta distinta
        assets[name].src = `asset/img/${name}.png`; 
        assets[name].onload = () => {
            loadedCount++;
            if (loadedCount === imgNames.length) callback();
        };
        assets[name].onerror = () => console.error(`Error: No se encuentra asset/img/${name}.png`);
    });
}