import { Platform } from '../entities/Platform.js';
import { Enemy } from '../entities/Enemy.js';
import mapData from '../data/mapdata.json';

const DEFAULT_MOVING = { speed: 2, range: 200 };
const DEFAULT_ENEMY_RANGE = 200;
const DEFAULT_ENEMY_SIZE = 40;

/** Đọc custom property của đối tượng Tiled. */
function prop(obj, name, fallback) {
    return obj.properties?.find((p) => p.name === name)?.value ?? fallback;
}

function findObjectLayer(data, name) {
    return data.layers.find((l) => l.type === 'objectgroup' && l.name === name);
}

export function toPlatform(obj) {
    const type = obj.class || obj.type || 'normal';
    if (type === 'moving') {
        return new Platform(obj.x, obj.y, obj.width, obj.height, type, prop(obj, 'range', DEFAULT_MOVING.range), prop(obj, 'speed', DEFAULT_MOVING.speed));
    }
    return new Platform(obj.x, obj.y, obj.width, obj.height, type);
}

export function toEnemy(obj) {
    return new Enemy(obj.x, obj.y, obj.width || DEFAULT_ENEMY_SIZE, obj.height || DEFAULT_ENEMY_SIZE, prop(obj, 'range', DEFAULT_ENEMY_RANGE));
}

/**
 * Dựng thế giới từ dữ liệu Tiled. Ném lỗi nếu không có layer nào chứa bục.
 * @returns {{platforms: Platform[], enemies: Enemy[]}}
 */
export function buildWorld(data = mapData) {
    const collisionLayer = findObjectLayer(data, 'CollisionLayer') ?? data.layers.find((l) => l.type === 'objectgroup');
    if (!collisionLayer?.objects) throw new Error('Map không có object layer nào để làm bục.');

    const enemyLayer = findObjectLayer(data, 'EnemyLayer');
    return {
        platforms: collisionLayer.objects.map(toPlatform),
        enemies: (enemyLayer?.objects ?? []).map(toEnemy),
    };
}
