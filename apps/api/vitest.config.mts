import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    root: './',
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'e2e',
          include: ['test/**/*.e2e-spec.ts'],
          // Los e2e comparten la BD de pruebas: se ejecutan de a un archivo.
          fileParallelism: false,
          hookTimeout: 30_000,
          testTimeout: 30_000,
          globalSetup: ['test/support/global-setup.ts'],
        },
      },
    ],
  },
});
