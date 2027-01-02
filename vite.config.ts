import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
    base: './',  // Force relative paths for assets
    
    input: {
        main: resolve(import.meta.dirname, 'index.html'),
        bouncing: resolve(import.meta.dirname, 'demo', 'bouncing.html'),
        rects: resolve(import.meta.dirname, 'demo', 'rects.html'),
        lenlye: resolve(import.meta.dirname, 'demo', 'lenlye.html'),
        newton: resolve(import.meta.dirname, 'demo', 'newton.html'),
    }
});
