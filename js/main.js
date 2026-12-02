import { GameEngine } from './engine/GameEngine.js';
import { Player } from './entities/Player.js';
import { Platform } from './entities/Platform.js';
import { HanChicken } from './entities/HanChicken.js';
import { buildWorld } from './core/MapLoader.js';
import { EventTracker } from './systems/EventTracker.js';
import { AIRuleEngine } from './systems/AIRuleEngine.js';
import { AIMessageGenerator } from './systems/AIMessageGenerator.js';
import { NPCDialogSystem } from './systems/NPCDialogSystem.js';
import { SoundManager } from './systems/SoundManager.js';
import { UIManager } from './ui/UIManager.js';
import { ApiSettingsModal } from './ui/ApiSettingsModal.js';

const GAME_WIDTH = 1920;
const GAME_HEIGHT = 1080;
const PLAYER_SPAWN = { x: 1550, y: 4170 };
const NPC_SPAWN = { x: 1600, y: 730 };
const INTRO_DIALOG_DELAY_MS = 600;
const STAGE_KEYS = { easy: 'stage1', medium: 'stage2', hard: 'stage3', boss: 'stage4' };

// ===== Systems =====
const eventTracker = new EventTracker();
const aiMessageGenerator = new AIMessageGenerator();
const aiRuleEngine = new AIRuleEngine(aiMessageGenerator, eventTracker);
const soundManager = new SoundManager();
const npcDialogSystem = new NPCDialogSystem(aiMessageGenerator, { onSpeak: () => soundManager.playConversation() });
const uiManager = new UIManager();

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const gameContainer = document.getElementById('game-container');
let engine = null;
let currentScene = 1;

// ===== AI config =====
function applyAIConfig(config) {
    if (config) {
        aiMessageGenerator.setAPIEndpoint(config.endpoint, config.apiKey);
    } else {
        aiMessageGenerator.setAPIEndpoint(null, null);
    }
}

// ===== Sound wiring =====
eventTracker.on('jump', () => soundManager.playJump());
eventTracker.on('bounce', () => soundManager.playJump());
eventTracker.on('fall', () => soundManager.playFall());
eventTracker.on('walk', ({ direction }) => soundManager.playWalkSound(currentScene, direction));

function switchScene(sceneNumber) {
    currentScene = sceneNumber;
    soundManager.playBackgroundMusic(sceneNumber);
}

function changeStage(stageName) {
    npcDialogSystem.onStageChange(stageName);
    const key = STAGE_KEYS[stageName] ?? (Object.values(STAGE_KEYS).includes(stageName) ? stageName : null);
    if (key) aiMessageGenerator.prefetchStageTaunts(key, { fallCount: eventTracker.getFallCount() });
}

// Hook cho dev/test thủ công trong console. Không dùng trong code game.
window.chuckKing = {
    triggerNPCDialog: (key) => npcDialogSystem.showDialog(key),
    changeStage,
    switchScene,
};

// ===== Game start =====
async function startGame(config) {
    if (!engine) return;
    applyAIConfig(config);
    modal.markGameStarted();
    modal.hide();
    gameContainer.classList.remove('hidden');

    const { player } = engine;
    engine.camera.reset(player.x - GAME_WIDTH / 2, player.y - GAME_HEIGHT / 2);
    soundManager.playBackgroundMusic(currentScene);
    engine.start();

    setTimeout(() => npcDialogSystem.showDialog('intro'), INTRO_DIALOG_DELAY_MS);

    // Prefetch nội dung AI ở nền (không chặn game)
    await aiMessageGenerator.prefetchAllDialogs();
    aiMessageGenerator.prefetchStageTaunts('stage1', { fallCount: 0 });
}

const modal = new ApiSettingsModal({
    onStart: startGame,
    onApply: applyAIConfig,
});

document.getElementById('mute-ai-btn').addEventListener('click', (e) => {
    aiRuleEngine.toggleMute();
    const muted = aiRuleEngine.isMuted();
    e.currentTarget.textContent = muted ? 'Bật AI' : 'Tắt AI';
    e.currentTarget.classList.toggle('muted', muted);
    e.currentTarget.setAttribute('aria-pressed', String(muted));
});

// ===== Bootstrap =====
function init() {
    let platforms;
    let enemies = [];
    let mapError = null;

    try {
        ({ platforms, enemies } = buildWorld());
    } catch (err) {
        console.error('Lỗi nạp map:', err);
        mapError = err.message;
        // Sàn dự phòng ngay dưới chân người chơi để game vẫn chạy được
        platforms = [new Platform(0, PLAYER_SPAWN.y + 150, GAME_WIDTH, 200, 'normal')];
    }

    const player = new Player(PLAYER_SPAWN.x, PLAYER_SPAWN.y, eventTracker);
    engine = new GameEngine({
        canvas,
        ctx,
        player,
        platforms,
        eventTracker,
        aiRuleEngine,
        uiManager,
        npcDialogSystem,
        enemies,
        npcs: [new HanChicken(NPC_SPAWN.x, NPC_SPAWN.y)],
    });

    modal.show();
    if (mapError) modal.showStatus(`⚠️ ${mapError}. Đang dùng sàn dự phòng.`, 'error');
}

init();
