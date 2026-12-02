import { loadImage } from '../core/assets.js';

export const PHYSICS = {
    // Trọng lực & rơi
    gravity: 1.0,
    fallMultiplier: 1.6,
    maxFallSpeed: 30,

    // Di chuyển
    accel: 1.5,
    maxSpeed: 12,
    friction: 0.82,
    iceFriction: 0.98,
    iceAccelFactor: 0.1,
    airResistance: 1.0,

    // Nhảy
    jumpChargeSpeed: 2.5,
    maxJumpForce: 28,
    minJumpForce: 12,
    bounceForce: 25,

    // Dốc
    slopeSlideSpeed: 12,
    slopeStickForce: 5,

    // Ngã
    hardLandingStunMs: 1000,
    hardLandingDistance: 540,
};

/** Chiều cao mỗi "khu vực" dùng để AI nhận ra người chơi cứ rơi ở cùng một chỗ. */
const ZONE_HEIGHT = 540;

const isLeft = (keys) => keys['ArrowLeft'] || keys['KeyA'];
const isRight = (keys) => keys['ArrowRight'] || keys['KeyD'];

export class Player {
    constructor(x, y, eventTracker) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.w = 70;
        this.h = 70;
        this.vx = 0;
        this.vy = 0;
        this.isGrounded = false;
        this.charge = 0;
        this.platformType = 'air';
        this.standingOnPlatform = null;
        this.facingRight = true;
        this.eventTracker = eventTracker;

        this.isWalking = false;
        this.lastWalkDirection = null;

        this.isLanding = false;
        this.fallStunTimer = 0;
        this.peakY = y;

        // Animation
        this.images = {
            run: loadImage('Walk.png'),
            idle: loadImage('idle.png'),
            jump: loadImage('Jump.png'),
            fall: loadImage('Fall.png'),
            appearing: loadImage('Appearing (96x96).png'),
            disappearing: loadImage('Desappearing (96x96).png'),
        };
        this.maxFrames = { run: 6, idle: 2, jump: 6, fall: 6, appearing: 7, disappearing: 7 };

        this.frameX = 0;
        this.frameInterval = 1000 / 16;
        this.frameTimer = 0;
        this.currentState = 'appearing';
    }

    get isSpawning() {
        return this.currentState === 'appearing' || this.currentState === 'disappearing';
    }

    reset() {
        this.x = this.startX;
        this.y = this.startY;
        this.vx = 0;
        this.vy = 0;
        this.charge = 0;
        this.currentState = 'appearing';
        this.frameX = 0;
        this.frameTimer = 0;
        this.facingRight = true;
        this.isLanding = false;
        this.fallStunTimer = 0;
        this.peakY = this.startY;
        this.isWalking = false;
        this.lastWalkDirection = null;
        this.standingOnPlatform = null;
        this.platformType = 'air';
    }

    /** Id khu vực nơi người chơi bắt đầu cú rơi (đỉnh quỹ đạo). */
    fallZone() {
        return `zone${Math.floor(this.peakY / ZONE_HEIGHT)}`;
    }

    die() {
        if (this.currentState === 'disappearing') return;
        this.currentState = 'disappearing';
        this.frameX = 0;
        this.frameTimer = 0;
        this.vx = 0;
        this.vy = 0;
        this.eventTracker?.track('fall', { zone: this.fallZone() });
    }

    jump() {
        if (!this.isGrounded || this.isSpawning) return;
        this.vy = -Math.max(this.charge, PHYSICS.minJumpForce);
        this.isGrounded = false;
        this.charge = 0;
        this.platformType = 'air';
        this.isLanding = false;
        this.fallStunTimer = 0;
        this.eventTracker?.track('jump');
    }

    update(input, platforms, worldWidth, worldHeight, deltaTime = 1000 / 60) {
        if (this.currentState === 'disappearing') {
            this.updateAnimation(deltaTime);
            return;
        }

        // Nhảy được xếp hàng từ keyup, xử lý trong bước fixed-update để không phụ thuộc framerate
        if (input.jumpReleased) {
            input.jumpReleased = false;
            this.jump();
            this.charge = 0;
        }

        // Bục di chuyển mang người chơi đi theo
        if (this.isGrounded && this.standingOnPlatform && this.platformType === 'moving') {
            this.x += this.standingOnPlatform.velocityX;
        }

        if (this.currentState === 'appearing') {
            this.vx *= 0.5;
            this.charge = 0;
        } else {
            this.handleInput(input, deltaTime);
        }

        this.vx = Math.max(-PHYSICS.maxSpeed, Math.min(PHYSICS.maxSpeed, this.vx));
        this.vx *= this.currentFriction();

        this.vy += this.vy < 0 ? PHYSICS.gravity : PHYSICS.gravity * PHYSICS.fallMultiplier;
        this.vy = Math.min(this.vy, PHYSICS.maxFallSpeed);

        this.x += this.vx;
        this.resolveHorizontal(platforms);

        const wasGrounded = this.isGrounded;
        this.y += this.vy;
        this.resolveVertical(platforms);

        this.updateFallTracking(wasGrounded, worldHeight);

        // Giới hạn biên thế giới
        if (this.x < 0) {
            this.x = 0;
            this.vx = 0;
        } else if (this.x + this.w > worldWidth) {
            this.x = worldWidth - this.w;
            this.vx = 0;
        }
        if (this.y > worldHeight) this.die();

        this.updateAnimation(deltaTime);
    }

    currentFriction() {
        if (!this.isGrounded) return PHYSICS.airResistance;
        return this.platformType === 'ice' ? PHYSICS.iceFriction : PHYSICS.friction;
    }

    handleInput(input, deltaTime) {
        const keys = input.keys;

        // Đang nằm bẹp: bấm phím bất kỳ để dậy sớm
        if (this.isLanding) {
            this.fallStunTimer -= deltaTime;
            if (this.fallStunTimer <= 0 || isLeft(keys) || isRight(keys) || keys['Space']) {
                this.isLanding = false;
                this.fallStunTimer = 0;
            }
        }

        if (!this.isGrounded) {
            this.isWalking = false;
            return;
        }

        const accel = this.platformType === 'ice' ? PHYSICS.accel * PHYSICS.iceAccelFactor : PHYSICS.accel;
        let direction = null;
        if (isLeft(keys)) {
            this.vx -= accel;
            this.facingRight = false;
            direction = 'left';
        }
        if (isRight(keys)) {
            this.vx += accel;
            this.facingRight = true;
            direction = 'right';
        }

        // Chỉ phát event khi bắt đầu đi / đổi hướng để tránh spam
        if (direction && (!this.isWalking || this.lastWalkDirection !== direction)) {
            this.eventTracker?.track('walk', { direction });
            this.isWalking = true;
            this.lastWalkDirection = direction;
        } else if (!direction) {
            this.isWalking = false;
            this.lastWalkDirection = null;
        }

        if (keys['Space']) {
            this.charge = Math.min(this.charge + PHYSICS.jumpChargeSpeed, PHYSICS.maxJumpForce);
        }
    }

    resolveHorizontal(platforms) {
        for (const p of platforms) {
            if (!p.isSolid || p.isSlope || p.type === 'oneWay') continue;
            if (!this.checkCollision(p)) continue;

            const fromLeft = this.x + this.w / 2 < p.x + p.w / 2;
            this.x = fromLeft ? p.x - this.w : p.x + p.w;

            this.vx = (p.velocityX - this.vx) * 0.4;
            if (Math.abs(this.vx) < 1) this.vx = fromLeft ? -2 : 2;
        }
    }

    resolveVertical(platforms) {
        let foundGround = false;

        for (const p of platforms) {
            if (!p.isSolid || !this.checkCollision(p)) continue;

            if (p.isSlope) {
                const surfaceY = p.slopeSurfaceY(this.x + this.w / 2);
                if (this.y + this.h < surfaceY) continue; // chân còn ở phía trên mặt dốc

                this.vx = p.type === 'slopeLeft' ? PHYSICS.slopeSlideSpeed : -PHYSICS.slopeSlideSpeed;
                this.y = surfaceY - this.h;
                this.vy = PHYSICS.slopeStickForce;
                this.land(p);
                foundGround = true;
            } else if (p.type === 'oneWay') {
                // Chỉ đứng được khi rơi từ phía trên xuống
                if (this.vy > 0 && this.y + this.h - this.vy <= p.y + 5) {
                    this.y = p.y - this.h;
                    this.vy = 0;
                    this.land(p);
                    foundGround = true;
                }
            } else if (this.vy > 0) {
                this.y = p.y - this.h;
                this.vy = 0;
                this.land(p);
                foundGround = true;

                if (p.type === 'bouncy') {
                    this.vy = -PHYSICS.bounceForce;
                    this.isGrounded = false;
                    this.eventTracker?.track('bounce');
                }
            } else if (this.vy < 0) {
                this.y = p.y + p.h;
                this.vy = 0;
            }
        }

        if (!foundGround) {
            this.isGrounded = false;
            this.standingOnPlatform = null;
            this.platformType = 'air';
        }
    }

    land(platform) {
        this.isGrounded = true;
        this.platformType = platform.type;
        this.standingOnPlatform = platform;
    }

    updateFallTracking(wasGrounded, worldHeight) {
        if (!wasGrounded && this.isGrounded) {
            const threshold = Math.min(worldHeight / 2, PHYSICS.hardLandingDistance);
            if (this.y - this.peakY > threshold) {
                this.isLanding = true;
                this.fallStunTimer = PHYSICS.hardLandingStunMs;
                this.currentState = 'fall';
                this.frameX = 4; // frame đập mặt
                this.frameTimer = 0;
                this.vx = 0;
                this.eventTracker?.track('fall', { zone: this.fallZone() });
            }
            this.peakY = this.y;
        } else if (!this.isGrounded) {
            this.peakY = Math.min(this.peakY, this.y);
        } else {
            this.peakY = this.y;
        }
    }

    updateAnimation(deltaTime) {
        if (!this.isSpawning) {
            let next;
            if (!this.isGrounded) {
                this.isLanding = false;
                next = 'jump';
            } else if (this.isLanding) {
                next = 'fall';
            } else {
                next = Math.abs(this.vx) > 0.5 ? 'run' : 'idle';
            }
            if (next !== this.currentState) {
                this.currentState = next;
                this.frameX = 0;
                this.frameTimer = 0;
            }
        }

        this.frameTimer += deltaTime;
        if (this.frameTimer <= this.frameInterval) return;
        this.frameTimer = 0;
        this.frameX++;

        const max = this.maxFrames[this.currentState] ?? 1;
        if (this.frameX < max) return;

        if (this.currentState === 'appearing') {
            this.currentState = 'idle';
            this.frameX = 0;
        } else if (this.currentState === 'disappearing') {
            this.reset();
        } else if (this.currentState === 'fall' && this.isLanding) {
            this.frameX = max - 1; // giữ frame nằm bẹp
        } else {
            this.frameX = 0;
        }
    }

    /** AABB. Bục dốc được lọc thêm theo mặt dốc trong resolveVertical. */
    checkCollision(p) {
        return (
            this.x + this.w > p.x &&
            this.x < p.x + p.w &&
            this.y + this.h > p.y &&
            this.y < p.y + p.h
        );
    }

    draw(ctx, camera) {
        const { screenX, screenY } = camera ? camera.worldToScreen(this.x, this.y) : { screenX: this.x, screenY: this.y };
        const image = this.images[this.currentState] ?? this.images.idle;

        const spawning = this.isSpawning;
        const frameSize = spawning ? 96 : 32;
        const scale = spawning ? 3 : 1;
        const dw = this.w * scale;
        const dh = this.h * scale;
        const offX = -(dw - this.w) / 2;
        const offY = -(dh - this.h) / 2;

        if (image.complete && image.naturalWidth > 0) {
            ctx.save();
            if (!this.facingRight && !spawning) {
                ctx.translate(screenX + this.w, screenY);
                ctx.scale(-1, 1);
                ctx.drawImage(image, this.frameX * frameSize, 0, frameSize, frameSize, 0, 0, dw, dh);
            } else {
                ctx.drawImage(image, this.frameX * frameSize, 0, frameSize, frameSize, screenX + offX, screenY + offY, dw, dh);
            }
            ctx.restore();
        } else {
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(screenX, screenY, this.w, this.h);
        }

        if (this.charge > 0 && !spawning) {
            const centerX = screenX + this.w / 2;
            const barWidth = 40;
            ctx.fillStyle = 'lime';
            ctx.beginPath();
            ctx.arc(centerX, screenY - 15, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'yellow';
            ctx.fillRect(centerX - barWidth / 2, screenY - 10, (this.charge / PHYSICS.maxJumpForce) * barWidth, 5);
        }
    }
}
