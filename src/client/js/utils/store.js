class Store {
  constructor(initialState = {}) {
    this.state = { ...initialState };
    this.listeners = new Map();
    this.middlewares = [];
  }

  getState() {
    return { ...this.state };
  }

  setState(updater) {
    const prevState = { ...this.state };
    let newState;

    if (typeof updater === 'function') {
      newState = { ...this.state, ...updater(this.state) };
    } else {
      newState = { ...this.state, ...updater };
    }

    let finalState = newState;
    for (const middleware of this.middlewares) {
      finalState = middleware(prevState, newState, finalState) || finalState;
    }

    this.state = finalState;
    this.notify(prevState, finalState);
  }

  subscribe(key, listener) {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }
    this.listeners.get(key).add(listener);
    return () => this.unsubscribe(key, listener);
  }

  unsubscribe(key, listener) {
    if (this.listeners.has(key)) {
      this.listeners.get(key).delete(listener);
    }
  }

  notify(prevState, newState) {
    const changedKeys = Object.keys(newState).filter(
      key => JSON.stringify(prevState[key]) !== JSON.stringify(newState[key])
    );

    changedKeys.forEach(key => {
      if (this.listeners.has(key)) {
        this.listeners.get(key).forEach(listener => {
          try {
            listener(newState[key], prevState[key], newState);
          } catch (e) {
            console.error('Store listener error:', e);
          }
        });
      }
    });

    if (this.listeners.has('*')) {
      this.listeners.get('*').forEach(listener => {
        try {
          listener(newState, prevState);
        } catch (e) {
          console.error('Store listener error:', e);
        }
      });
    }
  }

  use(middleware) {
    this.middlewares.push(middleware);
  }

  reset() {
    const initialState = {};
    Object.keys(this.state).forEach(key => {
      initialState[key] = undefined;
    });
    this.setState(initialState);
  }
}

const createStore = (initialState) => new Store(initialState);

const loggerMiddleware = (prevState, newState, finalState) => {
  const changed = Object.keys(newState).filter(
    key => JSON.stringify(prevState[key]) !== JSON.stringify(newState[key])
  );
  if (changed.length > 0 && console.debug) {
    console.debug('Store update:', changed, { prev: prevState, next: finalState });
  }
  return finalState;
};

const persistMiddleware = (storageKey) => (prevState, newState, finalState) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(finalState));
  } catch (e) {
    console.warn('Failed to persist state:', e);
  }
  return finalState;
};

const loadPersistedState = (storageKey) => {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : {};
  } catch (e) {
    console.warn('Failed to load persisted state:', e);
    return {};
  }
};

if (typeof window !== 'undefined') {
  window.Store = Store;
  window.createStore = createStore;
  window.loggerMiddleware = loggerMiddleware;
  window.persistMiddleware = persistMiddleware;
  window.loadPersistedState = loadPersistedState;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    Store,
    createStore,
    loggerMiddleware,
    persistMiddleware,
    loadPersistedState
  };
}
