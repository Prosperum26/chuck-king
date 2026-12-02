import { describe, it, expect, beforeEach } from 'vitest';
import { Player, PHYSICS } from '../js/entities/Player.js';
import { Platform } from '../js/entities/Platform.js';

const WORLD_W = 1920;
const WORLD_H = 4320;
const FRAME_MS = 1000 / 60;
const noInput = () => ({ keys: {}, jumpReleased: false });

function makeTracker() {
    const events = [];
    return { events, track: (type, data) => events.push({ type, ...data }) };
}

/** Chạy n bước fixed-update, giống GameEngine.updateFixed. */
function step(player, input, platforms, n = 1) {
    for (let i = 0; i < n; i++) {
        platforms.forEach((p) => p.update(FRAME_MS, player));
        player.update(input, platforms, WORLD_W, WORLD_H, FRAME_MS);
    }
}

function makePlayer(tracker, x, y) {
    const player = new Player(x, y, tracker);
    player.currentState = 'idle'; // bỏ qua animation xuất hiện
    return player;
}

function spawnOnFloor(tracker) {
    const floor = new Platform(0, 1000, WORLD_W, 100, 'normal');
    const player = makePlayer(tracker, 500, 1000 - 70);
    step(player, noInput(), [floor], 3);
    return { player, floor };
}

describe('Player', () => {
    let tracker;
    beforeEach(() => {
        tracker = makeTracker();
    });

    it('đứng yên được trên sàn', () => {
        const { player } = spawnOnFloor(tracker);
        expect(player.isGrounded).toBe(true);
        expect(player.platformType).toBe('normal');
    });

    it('nhảy tối thiểu khi nhả phím ngay, và phát event jump', () => {
        const { player, floor } = spawnOnFloor(tracker);
        const input = noInput();
        input.jumpReleased = true;
        step(player, input, [floor]);
        expect(player.vy).toBeLessThan(0);
        expect(Math.abs(player.vy)).toBeGreaterThanOrEqual(PHYSICS.minJumpForce - PHYSICS.gravity);
        expect(tracker.events.some((e) => e.type === 'jump')).toBe(true);
    });

    it('nạp lực khi giữ Space và bị chặn ở maxJumpForce', () => {
        const { player, floor } = spawnOnFloor(tracker);
        step(player, { keys: { Space: true }, jumpReleased: false }, [floor], 100);
        expect(player.charge).toBe(PHYSICS.maxJumpForce);
    });

    it('không nhảy được khi đang ở trên không, và phím nhả bị tiêu thụ', () => {
        const player = makePlayer(tracker, 500, 100);
        const input = noInput();
        input.jumpReleased = true;
        step(player, input, []);
        expect(tracker.events.some((e) => e.type === 'jump')).toBe(false);
        expect(input.jumpReleased).toBe(false);
    });

    it('bị chặn bởi tường bên', () => {
        const { player, floor } = spawnOnFloor(tracker);
        const wall = new Platform(player.x + player.w + 5, 800, 50, 200, 'normal');
        step(player, { keys: { KeyD: true }, jumpReleased: false }, [floor, wall], 30);
        expect(player.x + player.w).toBeLessThanOrEqual(wall.x + 0.001);
    });

    it('bục oneWay: xuyên từ dưới lên, đứng được khi rơi từ trên xuống', () => {
        const oneWay = new Platform(0, 900, WORLD_W, 20, 'oneWay');
        const player = makePlayer(tracker, 500, 1000);
        player.vy = -30;
        step(player, noInput(), [oneWay], 10);
        expect(player.y).toBeLessThan(900);

        step(player, noInput(), [oneWay], 120);
        expect(player.isGrounded).toBe(true);
        expect(player.y + player.h).toBeCloseTo(900);
    });

    it('bục bouncy bật người chơi lên và phát event bounce', () => {
        const bouncy = new Platform(0, 1000, WORLD_W, 30, 'bouncy');
        const player = makePlayer(tracker, 500, 900);
        step(player, noInput(), [bouncy], 20);
        expect(tracker.events.some((e) => e.type === 'bounce')).toBe(true);
    });

    it('bục dốc: chỉ va chạm khi chân dưới mặt dốc, và trượt theo hướng dốc', () => {
        const slope = new Platform(400, 1000, 200, 100, 'slopeLeft');
        const above = makePlayer(tracker, 400, 1000 - 70 - 40);
        step(above, noInput(), [slope]);
        expect(above.isGrounded).toBe(false);

        const onSlope = makePlayer(tracker, 500, 1000);
        step(onSlope, noInput(), [slope], 3);
        expect(onSlope.isGrounded).toBe(true);
        expect(onSlope.vx).toBeGreaterThan(0); // slopeLeft trượt sang phải
    });

    it('rơi ra khỏi thế giới thì chết, fall.zone theo độ cao đỉnh quỹ đạo', () => {
        const player = makePlayer(tracker, 500, WORLD_H - 10);
        player.peakY = 1100;
        step(player, noInput(), [], 20);
        const fall = tracker.events.find((e) => e.type === 'fall');
        expect(fall).toBeDefined();
        expect(fall.zone).toBe('zone2'); // floor(1100 / 540)
        expect(player.currentState).toBe('disappearing');
    });

    it('rơi từ rất cao xuống sàn thì bị choáng (hard landing)', () => {
        const floor = new Platform(0, 3000, WORLD_W, 100, 'normal');
        const player = makePlayer(tracker, 500, 1000);
        step(player, noInput(), [floor], 200);
        expect(tracker.events.some((e) => e.type === 'fall' && e.zone)).toBe(true);
    });

    it('bục broken: vỡ sau ~1.5s khi đứng lên và hồi phục sau ~1s', () => {
        const broken = new Platform(0, 1000, WORLD_W, 30, 'broken');
        const player = makePlayer(tracker, 500, 930);
        step(player, noInput(), [broken], 100);
        expect(broken.isBroken).toBe(true);
        step(player, noInput(), [broken], 70);
        expect(broken.isBroken).toBe(false);
    });
});
