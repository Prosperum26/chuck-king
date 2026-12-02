import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig(({ command }) => ({
    // Build dùng đường dẫn tương đối để chạy được dưới /<repo>/ của GitHub Pages
    base: command === 'build' ? './' : '/',
    build: {
        assetsDir: 'bundle',
        rollupOptions: {
            input: {
                menu: resolve(import.meta.dirname, 'index.html'),
                game: resolve(import.meta.dirname, 'game.html'),
            },
        },
    },
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.js'],
    },
}));
