/**
 * PetEventBus — 轻量本地解耦事件总线（Step 1 / 攻坚单 E 标准插件总线）
 * 标准事件：onKeyStroke / onMouseAction / onPetHead / onIdleTick / onFocusComplete / onMilestoneReached
 * 同时兼容 pet:* 命名空间，零外部依赖、纯本地运行。
 */
export const PET_EVENTS = Object.freeze({
  KEY_STROKE: 'onKeyStroke',
  MOUSE_ACTION: 'onMouseAction',
  PET_HEAD: 'onPetHead',
  IDLE_TICK: 'onIdleTick',
  FOCUS_COMPLETE: 'onFocusComplete',
  MILESTONE_REACHED: 'onMilestoneReached'
});

const ALIASES = Object.freeze({
  'pet:keystroke': PET_EVENTS.KEY_STROKE,
  'pet:mouse': PET_EVENTS.MOUSE_ACTION,
  'pet:petted': PET_EVENTS.PET_HEAD,
  'pet:combo': PET_EVENTS.MILESTONE_REACHED
});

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
    const dispatch = name => {
      const set = this._listeners.get(name);
      if (set) {
        for (const fn of set) {
          try { fn(detail, name); } catch {}
        }
      }
    };
    dispatch(eventType);
    const alias = ALIASES[eventType];
    if (alias && alias !== eventType) dispatch(alias);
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
