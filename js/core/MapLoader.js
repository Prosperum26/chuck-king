import { Platform } from '../entities/Platform.js';
import { Enemy } from '../entities/Enemy.js';

const MAP_URL = new URL('../assets/map/mapdata.json', import.meta.url).href;

const DEFAULT_MOVING = { speed: 2, range: 200 };
const DEFAULT_ENEMY_RANGE = 200;
const DEFAULT_ENEMY_SIZE = 40;

/** Đọc custom property của đối tượng Tiled. */
function prop(obj, name, fallback) {
    return obj.properties?.find((p) => p.name === name)?.value ?? fallback;
}

function findObjectLayer(mapData, name) {
    return mapData.layers.find((l) => l.type === 'objectgroup' && l.name === name);
}

function toPlatform(obj) {
    const type = obj.class || obj.type || 'normal';
    if (type === 'moving') {
        return new Platform(obj.x, obj.y, obj.width, obj.height, type, prop(obj, 'range', DEFAULT_MOVING.range), prop(obj, 'speed', DEFAULT_MOVING.speed));
    }
    return new Platform(obj.x, obj.y, obj.width, obj.height, type);
}

function toEnemy(obj) {
    return new Enemy(obj.x, obj.y, obj.width || DEFAULT_ENEMY_SIZE, obj.height || DEFAULT_ENEMY_SIZE, prop(obj, 'range', DEFAULT_ENEMY_RANGE));
}

/**
 * Nạp map Tiled (JSON). Ném lỗi nếu không đọc được hoặc không có layer va chạm.
 * @returns {Promise<{platforms: Platform[], enemies: Enemy[]}>}
 */
export async function loadMap() {
    const response = await fetch(MAP_URL);
    if (!response.ok) throw new Error(`Không tải được map (HTTP ${response.status})`);
    const mapData = await response.json();

    const collisionLayer = findObjectLayer(mapData, 'CollisionLayer') ?? mapData.layers.find((l) => l.type === 'objectgroup');
    if (!collisionLayer?.objects) throw new Error('Map không có object layer nào để làm bục.');

    const enemyLayer = findObjectLayer(mapData, 'EnemyLayer');
    return {
        platforms: collisionLayer.objects.map(toPlatform),
        enemies: (enemyLayer?.objects ?? []).map(toEnemy),
    };
}
