import * as CANNON from './vendor/cannon-es.js';

// Keep the physics engine bundled locally for offline desktop use.
window.CANNON = CANNON;
await import('./pizza-3d.js');
await import('./pizza.js');
