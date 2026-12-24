// Builds the game and serves it for the browser checks. One process, so it always stops cleanly.
import { build, preview } from 'vite';

await build({ logLevel: 'warn' });
await preview({ logLevel: 'warn', preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
