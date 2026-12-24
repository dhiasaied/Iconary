import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';

export default defineConfig({
  base: './',
  resolve: { mainFields: ['module'] },
  plugins: [angular({ disableTypeChecking: false })],
  worker: { format: 'es' },
  server: { port: 5295, strictPort: true },
  preview: { port: 5295, strictPort: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'angular', test: /node_modules[\\/](@angular|rxjs)[\\/]/, priority: 2 },
            { name: 'three', test: /node_modules[\\/](three|angular-three|ngxtension)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/ },
          ],
        },
      },
    },
  },
});
