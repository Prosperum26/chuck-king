import { describe, it, expect, vi } from 'vitest';
import { EventTracker } from '../js/systems/EventTracker.js';
import { AIRuleEngine } from '../js/systems/AIRuleEngine.js';
import { buildWorld } from '../js/core/MapLoader.js';

describe('EventTracker', () => {
    it('idle tăng theo dt và reset khi có input', () => {
        const t = new EventTracker();
        t.update(3);
        t.update(5);
        expect(t.getIdleTime()).toBe(8);
        expect(t.isIdle()).toBe(true);
        t.onPlayerInput();
        expect(t.getIdleTime()).toBe(0);
        expect(t.isIdle()).toBe(false);
    });

    it('đếm số lần rơi theo zone và phát event cho listener', () => {
        const t = new EventTracker();
        const onFall = vi.fn();
        t.on('fall', onFall);
        t.track('fall', { zone: 'zone3' });
        t.track('fall', { zone: 'zone3' });
        t.track('fall', { zone: 'zone1' });
        expect(t.getFallCount()).toBe(3);
        expect(t.getFallCountInZone('zone3')).toBe(2);
        expect(t.getLastFallZone()).toBe('zone1');
        expect(onFall).toHaveBeenCalledTimes(3);
    });

    it('listener lỗi không làm hỏng các listener khác', () => {
        const t = new EventTracker();
        const ok = vi.fn();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        t.on('jump', () => {
            throw new Error('boom');
        });
        t.on('jump', ok);
        t.track('jump');
        expect(ok).toHaveBeenCalled();
    });
});

describe('AIRuleEngine', () => {
    const setup = () => {
        const generator = { generateMessage: vi.fn() };
        const tracker = new EventTracker();
        return { generator, tracker, engine: new AIRuleEngine(generator, tracker) };
    };

    it('trêu khi vừa rơi, rồi nghỉ cooldown', () => {
        const { generator, tracker, engine } = setup();
        tracker.track('fall', { zone: 'zone1' });
        engine.checkTriggers();
        expect(generator.generateMessage).toHaveBeenCalledWith('fall', expect.any(Object));

        tracker.track('fall', { zone: 'zone2' });
        engine.checkTriggers(); // còn cooldown
        expect(generator.generateMessage).toHaveBeenCalledTimes(1);

        engine.update(10);
        engine.checkTriggers();
        expect(generator.generateMessage).toHaveBeenCalledTimes(2);
    });

    it('rơi >=3 lần cùng một zone thì kích hoạt stuck', () => {
        const { generator, tracker, engine } = setup();
        for (let i = 0; i < 3; i++) tracker.track('fall', { zone: 'zone4' });
        engine.checkTriggers();
        expect(generator.generateMessage).toHaveBeenCalledWith('stuck', expect.any(Object));
    });

    it('idle lâu thì trêu idle; mute thì im lặng', () => {
        const { generator, tracker, engine } = setup();
        tracker.update(20);
        engine.toggleMute();
        engine.checkTriggers();
        expect(generator.generateMessage).not.toHaveBeenCalled();
        engine.toggleMute();
        engine.checkTriggers();
        expect(generator.generateMessage).toHaveBeenCalledWith('idle', expect.any(Object));
    });
});

describe('MapLoader', () => {
    it('dựng được map thật của game', () => {
        const { platforms } = buildWorld();
        expect(platforms.length).toBeGreaterThan(10);
        expect(platforms.every((p) => p.w > 0 && p.h > 0)).toBe(true);
    });

    it('ném lỗi khi không có object layer', () => {
        expect(() => buildWorld({ layers: [{ type: 'tilelayer', name: 'x' }] })).toThrow();
    });

    it('đọc thuộc tính range/speed của bục moving', () => {
        const { platforms } = buildWorld({
            layers: [
                {
                    type: 'objectgroup',
                    name: 'CollisionLayer',
                    objects: [
                        { x: 0, y: 0, width: 64, height: 32, class: 'moving', properties: [{ name: 'range', value: 123 }, { name: 'speed', value: 3 }] },
                    ],
                },
            ],
        });
        expect(platforms[0].range).toBe(123);
        expect(platforms[0].speed).toBe(3);
    });
});
