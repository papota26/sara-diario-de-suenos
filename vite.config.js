import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' para que funcione en cualquier hosting (subcarpetas, GitHub Pages, etc.)
export default defineConfig({ base: './', plugins: [react()] });
