# 👑 Chuck King – AI Rage Platformer

<p align="center">
  <img src="assets/icon.png" width="120" alt="Chuck King Logo"/>
</p>

<p align="center">
  <b>2D Vertical Rage Platformer with AI Taunting System</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Engine-Canvas%202D-blue.svg" />
  <img src="https://img.shields.io/badge/Language-JavaScript-yellow.svg" />
  <img src="https://img.shields.io/badge/Architecture-Modular-green.svg" />
  <img src="https://img.shields.io/badge/AI-Rule--Based%20%2B%20API-purple.svg" />
  <img src="https://img.shields.io/badge/Deployment-Static%20Hosting-orange.svg" />
  <img src="https://img.shields.io/github/last-commit/Prosperum26/chuck-king" />
</p>

---

## 🎮 About The Game

**Chuck King** is a **web-based 2D vertical rage platformer** inspired by *Jump King*.

Players control the character using a **charge jump mechanic**:

- Hold the key to **charge the jump**
- Release to **jump**
- If you fall... you **lose all your progress** 😈

### Key Feature

> 🤖 **AI Rage System** – an AI system that teases the player when:
- They fall too many times
- They stay idle for too long
- They get stuck in the same area

The game is built entirely using **pure JavaScript with the Canvas 2D API**, without using any frameworks.
---

## 🚀 Live Demo

```
https://prosperum26.github.io/chuck-king/
```

---

## 🛠 Tech Stack

- **Rendering Engine:** HTML5 Canvas 2D
- **Language:** Vanilla JavaScript (ES modules), Vite + Vitest
- **Architecture:** Modular OOP
- **AI System:** 
  - Rule-based event engine
  - Optional external AI API (OpenAI-compatible)
- **Deployment:** Static hosting (GitHub Pages / Vercel / Netlify)

---

## ⚡ Quick Start

### 1️⃣ Chạy dev

Cần Node.js 20+.

```bash
npm install
npm run dev        # mở http://localhost:5173
```

Menu ở `/`, game ở `/game.html`. Trang test thủ công: `/dev/dialog-test.html`, `/dev/sound-test.html`.

### 2️⃣ Test & build

```bash
npm test           # Vitest: physics, EventTracker, AIRuleEngine, MapLoader
npm run build      # xuất ra dist/ (đường dẫn tương đối, dùng được trên GitHub Pages)
npm run preview    # xem thử bản build
```

Push lên `main` sẽ tự test, build và deploy qua `.github/workflows/deploy.yml`
(bật **Settings → Pages → Source: GitHub Actions** một lần).

---
### 3️⃣ Enable AI API (Optional)

Trong game có modal cấu hình:

- **Endpoint:** `https://api.openai.com/v1/chat/completions`
- **API Key:** key của bạn

Nếu không cấu hình → game tự fallback sang hardcoded messages.

---

## 🎮 Controls

| Action | Key |
|--------|------|
| Move Left | `Arrow Left` / `A` |
| Move Right | `Arrow Right` / `D` |
| Charge Jump | Hold `Space` / `Arrow Up` |
| Release Jump | Release key |
| Mute AI | Button góc phải dưới |

---

## 🧠 AI Rage System

### 🔍 Event Tracking

- `fallCount`
- `idleTime`
- `lastFallZone`
- `fallZones`
- `bounceCount`
- `stuckState`

### 🎯 Triggers

- Player falls off map
- Player idle too long
- Repeated fall in same zone
- Excessive retry loop

### 🧊 Cooldown System

AI có cooldown để tránh spam.

### 🗣 Message Sources

- Hardcoded taunts
- External AI API (optional)

---

## 🏗 Architecture Overview

```
js/
├── main.js                 # bootstrap: nối các hệ thống lại với nhau
├── core/
│   ├── assets.js           # đường dẫn + skin ảnh (nơi duy nhất biết thư mục assets/)
│   └── MapLoader.js        # đọc map Tiled -> Platform/Enemy
├── engine/
│   └── GameEngine.js       # vòng lặp fixed-step 60Hz, input, vẽ
├── entities/
│   ├── Player.js           # vật lý + animation
│   ├── Platform.js
│   ├── Enemy.js
│   └── HanChicken.js       # NPC
├── systems/
│   ├── Camera.js
│   ├── EventTracker.js     # jump/fall/idle + event bus
│   ├── AIRuleEngine.js     # khi nào AI trêu
│   ├── AIMessageGenerator.js
│   ├── LLMClient.js        # gọi OpenAI-compatible / Gemini + testAPI
│   ├── NPCDialogSystem.js
│   └── SoundManager.js
└── ui/
    ├── UIManager.js        # HUD
    └── ApiSettingsModal.js # modal nhập endpoint/key
dev/                        # trang test thủ công (dialog, sound)
```

### 🧩 Design Philosophy

- Separation of concerns
- Event-driven AI trigger
- Modular system architecture
- Easily extendable platform types
- AI fallback mechanism

---

## 🎨 Features

- Vertical map (4320px height)
- Multiple platform types:
  - Normal
  - Ice
  - Bouncy
  - Moving
  - Broken
  - Slope
- Enemy / NPC interaction
- Camera tracking
- Sound system
- HUD system
- AI taunting dialogue
- API configuration UI

---

## 📂 Documentation

Chi tiết dev documentation nằm trong:

```
docs/
```

- `PROJECT_STRUCTURE.md`
- `API_CONTRACT.md`
- `SETUP_GUIDE.md`
- `TESTING_GUIDE.md`
- `GIT_WORKFLOW.md`

---

## 📦 Deployment

Có thể deploy lên:

- GitHub Pages
- Vercel
- Netlify
- Bất kỳ static hosting nào

Không cần backend server.

---

## 🗺 Roadmap

- [ ] Leaderboard
- [ ] Save progress system
- [ ] Difficulty modes
- [ ] Advanced AI personality modes
- [ ] Mobile touch control

---

## 📜 License

Free to use for educational and personal purposes.

---

## 🌌 Meet The Team

<div align="center">

### 👑 Chuck King Dev Squad 👑

**Quảng Phú Hưng**  
**Nguyễn Thị Ngọc Quỳnh**  
**Huỳnh Nhật Huyền**  
**Nguyễn Thanh Bình**  
**Mai Danh Tiến**  
**Bùi Tần Uy Minh**  
**Võ Văn Thiện**  
**Ngô Hồng Ân**  
**Trần Hữu Thắng**

⚡ United by challenge. Driven by chaos. ⚡

</div>

---
<p align="center">
  Made with rage and JavaScript 🔥
</p>
