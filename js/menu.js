import { assetUrl } from './core/assets.js';

const MENU_THEME_VOLUME = 0.5;
const CLICK_VOLUME = 0.7;
const PLAYER_NAME_KEY = 'playerName';

const menuTheme = new Audio(assetUrl('sound/background/menuTheme.mp3'));
menuTheme.loop = true;
menuTheme.volume = MENU_THEME_VOLUME;

const clickSfx = new Audio(assetUrl('sound/SFX/minecraft_click.mp3'));
clickSfx.volume = CLICK_VOLUME;

// Trình duyệt chặn autoplay: chỉ phát nhạc sau tương tác đầu tiên
const startMusicOnce = () => {
    menuTheme.play().catch(() => {});
    document.removeEventListener('click', startMusicOnce);
    document.removeEventListener('keydown', startMusicOnce);
};
document.addEventListener('click', startMusicOnce);
document.addEventListener('keydown', startMusicOnce);
window.addEventListener('pagehide', () => menuTheme.pause());

const screenEl = (id) => document.getElementById(id);

function startGame() {
    const input = document.getElementById('playerName');
    const name = input.value.trim();
    if (!name) {
        alert('PLEASE INSERT YOUR NAME!');
        return;
    }
    try {
        localStorage.setItem(PLAYER_NAME_KEY, name);
    } catch {
        // storage bị chặn: vẫn cho vào game
    }
    window.location.href = 'game.html';
}

document.addEventListener('click', (e) => {
    const btn = e.target.closest('.pixel-btn');
    if (!btn) return;

    clickSfx.currentTime = 0;
    clickSfx.play().catch(() => {});

    if (btn.dataset.open) screenEl(btn.dataset.open).classList.add('active');
    else if (btn.dataset.close) screenEl(btn.dataset.close).classList.remove('active');
    else if ('start' in btn.dataset) startGame();
});
