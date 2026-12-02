import { platformAssets } from '../core/assets.js';

const TILE_SIZE = 32;
const BREAK_DELAY_FRAMES = 90; // 1.5s @60fps
const RESPAWN_DELAY_FRAMES = 60; // 1s @60fps

/** Màu dự phòng khi ảnh chưa load xong. */
const FALLBACK_COLORS = {
    ice: '#A5F2F3',
    bouncy: '#FF477E',
    moving: '#F4D03F',
    oneWay: '#2ECC71',
    fake: '#3f10b6',
    broken: '#7F8C8D',
};
const DEFAULT_COLOR = '#4A2C2A';

const isReady = (img) => !!img && img.complete && img.naturalWidth > 0;

export class Platform {
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     * @param {string} type  normal | ice | bouncy | moving | oneWay | broken | slopeLeft | slopeRight | fakeNormal | fakeOneWay
     * @param {number} param1  moving: range (px).
     * @param {number} param2  moving: speed (px/frame).
     */
    constructor(x, y, w, h, type = 'normal', param1 = 0, param2 = 1) {
        this.startX = x;
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.type = type;

        // Bục di chuyển
        this.range = 0;
        this.speed = 0;
        this.direction = 1;
        if (type === 'moving') {
            this.range = param1;
            this.speed = param2;
        }

        // Bục vỡ
        this.isBroken = false;
        this.isTriggered = false;
        this.breakTimer = 0;
        this.respawnTimer = 0;
    }

    /** Bục có thể đứng lên / va chạm hay không (bục giả và bục đã vỡ thì không). */
    get isSolid() {
        if (this.type === 'fakeNormal' || this.type === 'fakeOneWay') return false;
        if (this.type === 'broken' && this.isBroken) return false;
        return true;
    }

    get isSlope() {
        return this.type === 'slopeLeft' || this.type === 'slopeRight';
    }

    /** Độ dịch chuyển ngang của bục trong một bước fixed-update (dùng để mang người chơi theo). */
    get velocityX() {
        return this.type === 'moving' ? this.speed * this.direction : 0;
    }

    update(_deltaTime, player) {
        if (this.type === 'moving') {
            this.x += this.speed * this.direction;
            if (Math.abs(this.x - this.startX) > this.range) this.direction *= -1;
        } else if (this.type === 'broken') {
            this.updateBroken(player);
        }
    }

    updateBroken(player) {
        if (this.isBroken) {
            if (++this.respawnTimer >= RESPAWN_DELAY_FRAMES) {
                this.isBroken = false;
                this.respawnTimer = 0;
                this.breakTimer = 0;
                this.isTriggered = false;
            }
            return;
        }

        if (!this.isTriggered && player?.standingOnPlatform === this) {
            this.isTriggered = true;
        }
        if (!this.isTriggered) return;

        if (++this.breakTimer >= BREAK_DELAY_FRAMES) {
            this.isBroken = true;
            this.isTriggered = false;
            this.breakTimer = 0;
            // Người chơi còn đứng trên bục lúc nó vỡ -> rơi xuống
            if (player?.standingOnPlatform === this) {
                player.isGrounded = false;
                player.standingOnPlatform = null;
                player.platformType = 'air';
                player.y += 2;
            }
        }
    }

    /** Độ cao mặt dốc tại hoành độ worldX (đã kẹp trong bục). */
    slopeSurfaceY(worldX) {
        const t = Math.min(1, Math.max(0, (worldX - this.x) / this.w));
        return this.type === 'slopeLeft' ? this.y + t * this.h : this.y + (1 - t) * this.h;
    }

    draw(ctx, camera) {
        if (this.isBroken) return;
        const { screenX, screenY } = camera.worldToScreen(this.x, this.y);
        if (this.isSlope) this.drawSlope(ctx, screenX, screenY);
        else this.drawFlat(ctx, screenX, screenY);
    }

    drawSlope(ctx, sx, sy) {
        const img = this.type === 'slopeLeft' ? platformAssets.slopeLeft : platformAssets.slopeRight;
        if (isReady(img)) {
            ctx.drawImage(img, sx, sy, this.w, this.h);
            return;
        }
        ctx.fillStyle = '#E67E22';
        ctx.beginPath();
        if (this.type === 'slopeLeft') {
            ctx.moveTo(sx, sy);
        } else {
            ctx.moveTo(sx + this.w, sy);
        }
        ctx.lineTo(sx + this.w, sy + this.h);
        ctx.lineTo(sx, sy + this.h);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.stroke();
    }

    drawFlat(ctx, sx, sy) {
        const skins = platformAssets[this.type];
        const numTiles = Math.max(1, Math.round(this.w / TILE_SIZE));

        for (let i = 0; i < numTiles; i++) {
            const tileX = sx + i * TILE_SIZE;
            let img = null;
            if (skins instanceof HTMLImageElement) img = skins;
            else if (skins?.mid) {
                if (numTiles === 1 || (i > 0 && i < numTiles - 1)) img = skins.mid;
                else img = i === 0 ? skins.left : skins.right;
            }

            if (isReady(img)) {
                ctx.drawImage(img, tileX, sy, TILE_SIZE, this.h);
            } else {
                ctx.fillStyle = FALLBACK_COLORS[this.type] ?? DEFAULT_COLOR;
                ctx.fillRect(tileX, sy, TILE_SIZE, this.h);
                ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                ctx.strokeRect(tileX, sy, TILE_SIZE, this.h);
            }
        }
    }
}
