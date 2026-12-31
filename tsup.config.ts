import { defineConfig } from 'tsup';

const shared = { format: ['esm', 'cjs'] as ['esm', 'cjs'], target: 'es2020' };

// Two builds because only the React one carries "use client". The build script empties
// dist: `clean` here would let one build delete the other's files.
export default defineConfig([
  {
    ...shared,
    entry: { index: 'src/index.ts', styles: 'src/styles.css' },
    dts: { entry: { index: 'src/index.ts' } },
    // esbuild drops module directives while bundling, so it is re-added here.
    banner: { js: '"use client";' },
  },
  { ...shared, entry: { data: 'src/data.ts' }, dts: true },
]);
