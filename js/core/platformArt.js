/**
 * Vẽ bục bằng vector (canvas), phong cách khối pixel đồng bộ với UI.
 * Không dùng ảnh nên sắc nét ở mọi độ phân giải và không phải tải asset.
 */

const PX = 4; // một "điểm ảnh" của art
const SEAM_EVERY = 64;

/** top: mép sáng, face: mặt chính, shade: mép tối, line: viền, mark: họa tiết */
const PALETTES = {
    normal: { top: '#c58b5a', face: '#8c5a40', shade: '#5a3826', line: '#2a1912', mark: '#6e4631' },
    ice: { top: '#f2ffff', face: '#a5e8f3', shade: '#6cc0d8', line: '#2c5f77', mark: '#ffffff' },
    bouncy: { top: '#ff9ec2', face: '#ff477e', shade: '#b8225a', line: '#4a0f2a', mark: '#ffd1e0' },
    moving: { top: '#ffe58a', face: '#f5c542', shade: '#b8860b', line: '#4d3506', mark: '#4d3506' },
    oneWay: { top: '#b9f08c', face: '#5fb04a', shade: '#357a2f', line: '#14380f', mark: '#e4ffc8' },
    broken: { top: '#b9b2a8', face: '#837b72', shade: '#55504a', line: '#25221f', mark: '#25221f' },
};
PALETTES.fakeNormal = PALETTES.normal;
PALETTES.fakeOneWay = PALETTES.oneWay;
PALETTES.trigger1 = PALETTES.normal;
PALETTES.trigger2 = PALETTES.normal;

const rect = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

function drawSeamsAndNails(ctx, x, y, w, h, pal) {
    for (let sx = SEAM_EVERY; sx < w - PX; sx += SEAM_EVERY) {
        rect(ctx, x + sx, y + PX, PX / 2, h - PX * 2, pal.mark);
    }
    // đinh ở hai đầu
    if (h >= PX * 3) {
        const ny = y + h / 2 - PX / 2;
        rect(ctx, x + PX * 1.5, ny, PX, PX, pal.line);
        rect(ctx, x + w - PX * 2.5, ny, PX, PX, pal.line);
    }
}

function drawDecoration(ctx, type, x, y, w, h, pal) {
    const midY = y + h / 2;
    if (type === 'ice') {
        // vệt sáng chéo
        for (let gx = 24; gx < w - 24; gx += 72) {
            rect(ctx, x + gx, y + PX, PX * 3, PX / 2, pal.mark);
            rect(ctx, x + gx + PX, y + PX * 1.5, PX, PX / 2, pal.mark);
        }
    } else if (type === 'bouncy') {
        // lò xo: các vạch zigzag
        for (let gx = 16; gx < w - 16; gx += 24) {
            rect(ctx, x + gx, midY - PX, PX * 2, PX / 2, pal.mark);
            rect(ctx, x + gx + PX * 2, midY, PX * 2, PX / 2, pal.mark);
        }
    } else if (type === 'moving') {
        // mũi tên hai chiều
        const cx = x + w / 2;
        ctx.fillStyle = pal.mark;
        ctx.beginPath();
        ctx.moveTo(cx - 28, midY);
        ctx.lineTo(cx - 16, midY - 6);
        ctx.lineTo(cx - 16, midY + 6);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 28, midY);
        ctx.lineTo(cx + 16, midY - 6);
        ctx.lineTo(cx + 16, midY + 6);
        ctx.fill();
    } else if (type === 'oneWay' || type === 'fakeOneWay') {
        // mép trên chấm chấm báo hiệu "đi xuyên từ dưới lên"
        for (let gx = PX * 2; gx < w - PX * 2; gx += PX * 3) {
            rect(ctx, x + gx, y + PX, PX, PX / 2, pal.mark);
        }
    } else if (type === 'broken') {
        // vết nứt
        ctx.strokeStyle = pal.mark;
        ctx.lineWidth = 2;
        for (let gx = 40; gx < w - 20; gx += 96) {
            ctx.beginPath();
            ctx.moveTo(x + gx, y + PX);
            ctx.lineTo(x + gx + 6, midY);
            ctx.lineTo(x + gx - 3, midY + 4);
            ctx.lineTo(x + gx + 4, y + h - PX);
            ctx.stroke();
        }
    }
}

/** Vẽ bục phẳng. (x, y) là góc trên-trái trên màn hình. */
export function drawFlatPlatform(ctx, type, x, y, w, h, shake = 0) {
    const pal = PALETTES[type] ?? PALETTES.normal;
    x += shake;

    rect(ctx, x, y, w, h, pal.line); // viền
    const ix = x + 2;
    const iy = y + 2;
    const iw = w - 4;
    const ih = h - 4;
    rect(ctx, ix, iy, iw, ih, pal.face);
    const lip = Math.min(PX, Math.max(2, ih / 3));
    rect(ctx, ix, iy, iw, lip, pal.top);
    rect(ctx, ix, iy + ih - lip, iw, lip, pal.shade);

    drawSeamsAndNails(ctx, x, y, w, h, pal);
    drawDecoration(ctx, type, x, y, w, h, pal);
}

/** Vẽ bục dốc. slopeLeft: mặt dốc đi xuống về bên phải. */
export function drawSlopePlatform(ctx, type, x, y, w, h) {
    const pal = PALETTES.normal;
    const left = type === 'slopeLeft';
    const path = () => {
        ctx.beginPath();
        if (left) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + w, y + h);
            ctx.lineTo(x, y + h);
        } else {
            ctx.moveTo(x + w, y);
            ctx.lineTo(x + w, y + h);
            ctx.lineTo(x, y + h);
        }
        ctx.closePath();
    };

    ctx.save();
    path();
    ctx.fillStyle = pal.face;
    ctx.fill();
    ctx.clip();

    // sọc ván chéo theo mặt dốc
    ctx.strokeStyle = pal.mark;
    ctx.lineWidth = 3;
    for (let o = -h; o < w + h; o += 28) {
        ctx.beginPath();
        if (left) {
            ctx.moveTo(x + o, y);
            ctx.lineTo(x + o - h, y + h);
        } else {
            ctx.moveTo(x + w - o, y);
            ctx.lineTo(x + w - o + h, y + h);
        }
        ctx.stroke();
    }
    ctx.restore();

    // mép trượt (sáng) + viền
    ctx.strokeStyle = pal.top;
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (left) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + h);
    } else {
        ctx.moveTo(x + w, y);
        ctx.lineTo(x, y + h);
    }
    ctx.stroke();

    path();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.stroke();
}
