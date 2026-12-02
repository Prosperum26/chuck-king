/**
 * Asset registry - nơi duy nhất biết đường dẫn ảnh.
 * Dùng import.meta.url để đường dẫn đúng trên mọi host (GitHub Pages phân biệt hoa/thường:
 * thư mục asset luôn là "assets" viết thường).
 */
export const assetUrl = (path) => new URL(`../../assets/${path}`, import.meta.url).href;

export function loadImage(path) {
    const img = new Image();
    img.src = assetUrl(path);
    return img;
}

const tileSet = (prefix) => ({
    left: loadImage(`${prefix}1.png`),
    mid: loadImage(`${prefix}2.png`),
    right: loadImage(`${prefix}3.png`),
});

/** Skin cho từng loại bục. Các bục "fake*" / "trigger*" dùng lại skin của bục thật để người chơi không phân biệt được. */
export const platformAssets = {
    normal: tileSet('normal'),
    ice: tileSet('ice'),
    bouncy: tileSet('bouncy'),
    moving: tileSet('moving'),
    oneWay: tileSet('oneWay'),
    broken: tileSet('broken'),
    fakeNormal: tileSet('normal'),
    fakeOneWay: tileSet('oneWay'),
    trigger1: tileSet('normal'),
    trigger2: tileSet('normal'),
    normal_s1: loadImage('normal_s1.png'),
    normal_s2: loadImage('normal_s2.png'),
    slopeLeft: loadImage('slopeLeft.png'),
    slopeRight: loadImage('slopeRight.png'),
};
