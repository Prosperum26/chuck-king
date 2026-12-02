/**
 * Nền bầu trời vẽ bằng vector, đổi màu theo độ cao người chơi:
 * chân tháp là đêm (xanh thẫm, trăng, sao), đỉnh tháp là bình minh (vàng cam, mặt trời).
 * Vẽ theo dải màu (banding) để hợp phong cách pixel.
 */

const BANDS = 28;
const STAR_COUNT = 140;

// [r, g, b] cho (đỉnh màn hình, đáy màn hình) ở hai đầu hành trình
const NIGHT = { top: [11, 14, 31], bottom: [37, 48, 94] };
const DAWN = { top: [255, 168, 107], bottom: [255, 230, 168] };

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** PRNG có seed để ngôi sao luôn ở cùng vị trí giữa các lần chạy. */
function mulberry32(seed) {
    let a = seed;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export class Background {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        const rand = mulberry32(1337);
        this.stars = Array.from({ length: STAR_COUNT }, () => ({
            x: rand() * width,
            y: rand() * height * 0.75,
            size: rand() < 0.2 ? 6 : 4,
            phase: rand() * Math.PI * 2,
        }));
        this.clouds = Array.from({ length: 7 }, (_, i) => ({
            x: rand() * width,
            y: 120 + i * 120 + rand() * 60,
            w: 160 + rand() * 160,
            speed: 6 + rand() * 10,
        }));
    }

    /** @param {number} progress 0 = chân tháp, 1 = đỉnh tháp */
    draw(ctx, progress, timeMs) {
        const { width, height } = this;
        const p = Math.min(1, Math.max(0, progress));
        const top = mix(NIGHT.top, DAWN.top, p);
        const bottom = mix(NIGHT.bottom, DAWN.bottom, p);

        const bandH = Math.ceil(height / BANDS);
        for (let i = 0; i < BANDS; i++) {
            ctx.fillStyle = rgb(mix(top, bottom, i / (BANDS - 1)));
            ctx.fillRect(0, i * bandH, width, bandH + 1);
        }

        this.drawStars(ctx, 1 - p, timeMs);
        this.drawCelestial(ctx, p);
        this.drawClouds(ctx, p, timeMs);
        this.drawHills(ctx, p);
    }

    drawStars(ctx, visibility, timeMs) {
        if (visibility <= 0.02) return;
        for (const s of this.stars) {
            const twinkle = 0.5 + 0.5 * Math.sin(timeMs / 600 + s.phase);
            ctx.globalAlpha = visibility * (0.4 + 0.6 * twinkle);
            ctx.fillStyle = '#fff6d9';
            ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
        }
        ctx.globalAlpha = 1;
    }

    /** Trăng (đêm) chuyển dần thành mặt trời (bình minh). */
    drawCelestial(ctx, p) {
        const x = this.width * 0.78;
        const y = lerp(150, 260, p);
        const r = 56;
        const color = rgb(mix([232, 236, 255], [255, 214, 102], p));

        ctx.fillStyle = color;
        // quầng sáng: vài đĩa đồng tâm mờ dần
        for (let i = 3; i >= 1; i--) {
            ctx.globalAlpha = 0.07;
            this.fillDisc(ctx, x, y, r + i * 14);
        }
        ctx.globalAlpha = 1;
        this.fillDisc(ctx, x, y, r);
        if (p < 0.5) {
            // vết lõm trên mặt trăng
            ctx.fillStyle = 'rgba(37,48,94,0.25)';
            ctx.fillRect(x - 24, y - 16, 16, 16);
            ctx.fillRect(x + 8, y + 8, 12, 12);
        }
    }

    /** Đĩa tròn dựng từ các dải ngang 4px (kiểu pixel). */
    fillDisc(ctx, cx, cy, r) {
        for (let dy = -r; dy < r; dy += 4) {
            const half = Math.round(Math.sqrt(r * r - dy * dy) / 4) * 4;
            ctx.fillRect(cx - half, cy + dy, half * 2, 4);
        }
    }

    drawClouds(ctx, p, timeMs) {
        const alpha = 0.18 + 0.5 * p;
        ctx.fillStyle = `rgba(255,246,217,${alpha})`;
        for (const c of this.clouds) {
            const x = ((c.x + (timeMs / 1000) * c.speed) % (this.width + c.w)) - c.w;
            ctx.fillRect(x, c.y, c.w, 20);
            ctx.fillRect(x + 24, c.y - 16, c.w * 0.5, 16);
            ctx.fillRect(x + c.w * 0.55, c.y - 8, c.w * 0.3, 8);
        }
    }

    /** Đồi xa phía dưới màn hình, chỉ rõ khi ở gần chân tháp. */
    drawHills(ctx, p) {
        const strength = 1 - p;
        if (strength < 0.05) return;
        const base = this.height;
        ctx.fillStyle = `rgba(11,14,31,${0.85 * strength})`;
        for (let x = 0; x < this.width; x += 32) {
            const h = 60 + Math.round((Math.sin(x / 190) + Math.sin(x / 71 + 2)) * 22);
            ctx.fillRect(x, base - Math.max(24, h), 32, Math.max(24, h));
        }
    }
}
