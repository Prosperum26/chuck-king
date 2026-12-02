/**
 * Asset registry - nơi duy nhất biết đường dẫn ảnh.
 * Dùng BASE_URL của Vite để đúng trên mọi host (GitHub Pages phân biệt hoa/thường:
 * thư mục asset luôn là "assets" viết thường).
 */
export const assetUrl = (path) => encodeURI(`${import.meta.env.BASE_URL}assets/${path}`);

export function loadImage(path) {
    const img = new Image();
    img.src = assetUrl(path);
    return img;
}
