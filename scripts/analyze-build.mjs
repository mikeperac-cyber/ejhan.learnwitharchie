// Cross-platform `npm run analyze` wrapper.
// Sets ANALYZE=1 (which vite.config.ts reads to enable rollup-plugin-visualizer)
// then runs a production Vite build. Using a wrapper instead of an inline
// `ANALYZE=1 vite build` keeps it working on Windows PowerShell too.
import { build } from 'vite';

process.env.ANALYZE = '1';
process.env.NODE_ENV = 'production';

await build({ mode: 'production' });
console.log('✔ Bundle report: dist/bundle-report.html');
