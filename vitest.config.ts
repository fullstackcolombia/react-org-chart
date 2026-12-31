import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Vitest empties stylesheets by default; the theme test reads them.
    css: true,
    // Booting a worker per file is most of the run time; files clean up after themselves.
    pool: 'threads',
    isolate: false,
  },
});
