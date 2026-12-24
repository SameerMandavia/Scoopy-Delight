// Node has no localStorage; give the app code an in-memory one (reset between tests).

const make = () => {
  let store = {}
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v) },
    removeItem: (k) => { delete store[k] },
    clear: () => { store = {} },
  }
}
globalThis.localStorage = make()
globalThis.window = globalThis.window ?? { dispatchEvent: () => true }
globalThis.CustomEvent = globalThis.CustomEvent ?? class { constructor(type) { this.type = type } }
beforeEach(() => { globalThis.localStorage.clear() })
