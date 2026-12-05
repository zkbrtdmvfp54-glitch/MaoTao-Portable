import * as CANNON from './vendor/cannon-es.js';

// Keep the physics engine local so the transparent desktop pet works offline.
window.CANNON = CANNON;
await import('./wok-3d.js');
await import('./wok.js');
