import { defineConfig } from 'tsup';

export default defineConfig({
    entry: ['src/index.ts'],
    format: ['cjs', 'esm', 'iife'],
    globalName: 'Ylem',
    dts: true,
    splitting: false,
    sourcemap: true,
    clean: true,
    target: 'es2022',
    env: {
        NODE_ENV: process.env.NODE_ENV || 'development',
    },
    platform: 'neutral',
});