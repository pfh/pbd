import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
    input: {
        main: resolve(import.meta.dirname, 'index.html'),
        bouncing: resolve(import.meta.dirname, 'demo', 'bouncing.html'),
        rects: resolve(import.meta.dirname, 'demo', 'rects.html'),
        world: resolve(import.meta.dirname, 'demo', 'world.html'),
    }
});
