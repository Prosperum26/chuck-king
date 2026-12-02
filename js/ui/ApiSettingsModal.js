import { testAPI } from '../systems/LLMClient.js';

const $ = (id) => document.getElementById(id);

/**
 * Modal cấu hình AI API (endpoint + key). Key chỉ nằm trong bộ nhớ, không lưu vào storage.
 * Giao tiếp ra ngoài qua callback: onStart(config|null), onApply(config|null).
 */
export class ApiSettingsModal {
    constructor({ onStart, onApply }) {
        this.onStart = onStart;
        this.onApply = onApply;
        this.gameStarted = false;

        this.modal = $('api-key-modal');
        this.endpointInput = $('api-endpoint');
        this.keyInput = $('api-key');
        this.status = $('api-status');
        this.startFooter = $('modal-footer-start');
        this.settingsFooter = $('modal-footer-settings');
        this.buttons = {
            test: $('test-api-btn'),
            start: $('start-game-btn'),
            skip: $('skip-api-btn'),
            save: $('save-api-btn'),
            close: $('close-api-btn'),
            toggle: $('toggle-api-btn'),
        };
        this.bind();
    }

    bind() {
        const { test, start, skip, save, close, toggle } = this.buttons;
        test.addEventListener('click', () => this.validate());
        start.addEventListener('click', () => this.handleStart());
        skip.addEventListener('click', () => this.onStart(null));
        save.addEventListener('click', () => this.handleSave());
        close.addEventListener('click', () => this.hide());
        toggle.addEventListener('click', () => this.toggle());
    }

    show() {
        this.syncFooter();
        this.modal.classList.remove('hidden');
    }

    hide() {
        this.modal.classList.add('hidden');
    }

    toggle() {
        if (this.modal.classList.contains('hidden')) this.show();
        else this.hide();
    }

    markGameStarted() {
        this.gameStarted = true;
        this.syncFooter();
    }

    syncFooter() {
        this.startFooter.classList.toggle('hidden', this.gameStarted);
        this.settingsFooter.classList.toggle('hidden', !this.gameStarted);
    }

    showStatus(message, type) {
        this.status.textContent = message;
        this.status.className = `api-status ${type}`;
    }

    /** @returns {{endpoint: string, apiKey: string} | null} cả hai ô trống => null */
    readInputs() {
        const endpoint = this.endpointInput.value.trim();
        const apiKey = this.keyInput.value.trim();
        return endpoint && apiKey ? { endpoint, apiKey } : null;
    }

    /** Test API với giá trị đang nhập. Trả về config nếu hợp lệ, ngược lại null (đã hiện lỗi). */
    async validate() {
        const config = this.readInputs();
        if (!config) {
            this.showStatus('❌ Vui lòng nhập cả Endpoint và API Key', 'error');
            return null;
        }
        this.setBusy(true);
        this.showStatus('⏳ Đang kiểm tra API...', 'loading');
        const result = await testAPI(config.apiKey, config.endpoint);
        this.setBusy(false);
        if (!result.success) {
            this.showStatus(`❌ ${result.message}`, 'error');
            return null;
        }
        this.showStatus('✅ API Key hợp lệ!', 'success');
        return config;
    }

    setBusy(busy) {
        for (const b of [this.buttons.test, this.buttons.start, this.buttons.save]) b.disabled = busy;
    }

    async handleStart() {
        if (!this.readInputs()) return this.onStart(null); // để trống => chơi không API
        const config = await this.validate();
        if (config) this.onStart(config);
    }

    async handleSave() {
        if (!this.readInputs()) {
            this.showStatus('Đã xóa cấu hình API (chơi không API).', 'success');
            this.onApply(null);
            return;
        }
        const config = await this.validate();
        if (config) {
            this.showStatus('✅ Đã lưu và áp dụng API!', 'success');
            this.onApply(config);
        }
    }
}
