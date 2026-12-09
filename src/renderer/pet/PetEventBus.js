/**
 * PetEventBus — 轻量本地解耦事件总线
 * 为后续玩法扩展（如桌面农场、养成系统、炒菜/披萨联动）预留标准订阅钩子，零外部依赖、纯本地运行。
 */
export class PetEventBus {
  constructor() {
    this._listeners = new Map();
  }

  on(eventType, handler) {
    if (typeof handler !== 'function') return () => {};
    let set = this._listeners.get(eventType);
    if (!set) {
      set = new Set();
      this._listeners.set(eventType, set);
    }
    set.add(handler);
    return () => this.off(eventType, handler);
  }

  off(eventType, handler) {
    const set = this._listeners.get(eventType);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) this._listeners.delete(eventType);
  }

  emit(eventType, detail = {}) {
    const set = this._listeners.get(eventType);
    if (set) {
      for (const fn of set) {
        try { fn(detail, eventType); } catch {}
      }
    }
    const wildcard = this._listeners.get('*');
    if (wildcard) {
      for (const fn of wildcard) {
        try { fn(detail, eventType); } catch {}
      }
    }
  }

  clear() {
    this._listeners.clear();
  }
}
