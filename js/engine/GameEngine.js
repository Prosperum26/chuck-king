import { Camera } from '../systems/Camera.js';
import { Background } from '../core/Background.js';

const MAP_WIDTH = 1920;
const MAP_HEIGHT = 4320;
const VIEWPORT_WIDTH = 1920;
const VIEWPORT_HEIGHT = 1080;
const FIXED_DT = 1000 / 60;
const MAX_FRAME_TIME = 250; // tránh nhảy cóc sau khi đổi tab

const STOMP_BOUNCE = -18;
const KNOCKBACK_X = 15;
const KNOCKBACK_Y = -8;

export class GameEngine {
    constructor({ canvas, ctx, player, platforms, eventTracker, aiRuleEngine, uiManager, npcDialogSystem = null, enemies = [], npcs = [] }) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.player = player;
        this.platforms = platforms;
        this.enemies = enemies;
        this.npcs = npcs;
        this.eventTracker = eventTracker;
        this.aiRuleEngine = aiRuleEngine;
        this.uiManager = uiManager;
        this.npcDialogSystem = npcDialogSystem;

        this.camera = new Camera(MAP_WIDTH, MAP_HEIGHT, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
        this.background = new Background(VIEWPORT_WIDTH, VIEWPORT_HEIGHT);

        this.accumulator = 0;
        this.lastTime = 0;
        this.running = false;
        this.rafId = null;

        this.input = { keys: {}, jumpReleased: false };
        this.onKeyDown = this.onKeyDown.bind(this);
        this.onKeyUp = this.onKeyUp.bind(this);
        this.onBlur = this.onBlur.bind(this);
        this.loop = this.loop.bind(this);
    }

    // ===== Input =====
    onKeyDown(e) {
        this.input.keys[e.code] = true;
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        this.eventTracker.onPlayerInput();
    }

    onKeyUp(e) {
        this.input.keys[e.code] = false;
        this.eventTracker.onPlayerInput();
        if (e.code === 'Space') this.input.jumpReleased = true;
    }

    /** Mất focus thì thả hết phím, tránh nhân vật tự chạy mãi. */
    onBlur() {
        this.input.keys = {};
    }

    // ===== Lifecycle =====
    start() {
        if (this.running) return;
        this.running = true;
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
        window.addEventListener('blur', this.onBlur);
        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame(this.loop);
    }

    stop() {
        this.running = false;
        cancelAnimationFrame(this.rafId);
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
        window.removeEventListener('blur', this.onBlur);
    }

    loop(now) {
        if (!this.running) return;

        // rAF timestamp có thể nhỏ hơn lastTime ở frame đầu tiên nên chặn không cho âm
        const frameTime = Math.max(0, Math.min(now - this.lastTime, MAX_FRAME_TIME));
        this.lastTime = now;

        this.accumulator += frameTime;
        while (this.accumulator >= FIXED_DT) {
            this.updateFixed(FIXED_DT);
            this.accumulator -= FIXED_DT;
        }

        this.updatePerFrame(frameTime / 1000);
        this.draw();
        this.rafId = requestAnimationFrame(this.loop);
    }

    /** AI & UI: chạy mỗi frame với dt thật (giây). */
    updatePerFrame(dtSec) {
        const { eventTracker } = this;
        eventTracker.update(dtSec);
        this.aiRuleEngine.update(dtSec);
        this.aiRuleEngine.checkTriggers();

        const idle = eventTracker.getIdleTime();
        const falls = eventTracker.getFallCount();
        this.uiManager.update(dtSec);
        this.uiManager.updateStats(idle, falls);
        this.npcDialogSystem?.update(dtSec, { idleTime: idle, fallCount: falls, score: 0 });
    }

    /** Vật lý: bước cố định 60Hz. */
    updateFixed(dtMs) {
        const { player } = this;
        for (const platform of this.platforms) platform.update(dtMs, player);
        player.update(this.input, this.platforms, MAP_WIDTH, MAP_HEIGHT, dtMs);

        for (const enemy of this.enemies) {
            enemy.update(dtMs);
            if (player.checkCollision(enemy)) this.handleEnemyContact(enemy);
        }
        for (const npc of this.npcs) npc.update(dtMs);

        this.camera.update(player);
    }

    handleEnemyContact(enemy) {
        const { player } = this;
        const stomping = player.vy > 0 && player.y + player.h < enemy.y + enemy.h / 2 + 10;
        if (stomping) {
            player.vy = STOMP_BOUNCE;
            player.y = enemy.y - player.h;
            return;
        }
        const pushDir = player.x + player.w / 2 > enemy.x + enemy.w / 2 ? 1 : -1;
        player.vx = pushDir * KNOCKBACK_X;
        player.vy = KNOCKBACK_Y;
        this.eventTracker.track('enemy_hit');
    }

    draw() {
        const { ctx, camera } = this;
        const climbable = MAP_HEIGHT - VIEWPORT_HEIGHT;
        this.background.draw(ctx, 1 - camera.y / climbable, performance.now());

        const drawVisible = (list) => {
            for (const e of list) {
                if (camera.isVisible(e.x, e.y, e.w, e.h)) e.draw(ctx, camera);
            }
        };
        drawVisible(this.platforms);
        drawVisible(this.npcs);
        drawVisible(this.enemies);
        this.player.draw(ctx, camera);
    }
}
