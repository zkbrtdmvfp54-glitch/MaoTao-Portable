const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function statePath() {
  const root = process.platform === 'win32'
    ? process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
    : process.platform === 'darwin'
      ? path.join(os.homedir(), 'Library', 'Application Support')
      : process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(root, 'MAOTAO', 'active-game.json');
}
function readState() {
  try {
    const value = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
    const stack = Array.isArray(value.stack) ? value.stack.filter(id => ['keyboard', 'wok', 'pizza'].includes(id)) : [];
    return { active: ['keyboard', 'wok', 'pizza'].includes(value.active) ? value.active : 'keyboard', stack };
  } catch {
    return { active: 'keyboard', stack: ['keyboard'] };
  }
}
function writeState(state) {
  try {
    const file = statePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state), 'utf8');
  } catch {
    // Ownership coordination is best-effort; a storage issue must not stop the keyboard pet.
  }
}
function activateGame(id) {
  if (!['keyboard', 'wok', 'pizza'].includes(id)) return;
  const state = readState();
  state.stack = state.stack.filter(value => value !== id);
  state.stack.push(id);
  state.active = id;
  writeState(state);
}
function deactivateGame(id) {
  if (!['keyboard', 'wok', 'pizza'].includes(id)) return;
  const state = readState();
  state.stack = state.stack.filter(value => value !== id);
  state.active = state.active === id ? (state.stack.at(-1) || 'keyboard') : state.active;
  if (!state.stack.length) state.stack = ['keyboard'];
  writeState(state);
}
function isActiveGame(id) {
  return readState().active === id;
}

module.exports = { activateGame, deactivateGame, isActiveGame };
