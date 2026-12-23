// Rendering a full page takes well under a second here, but a starved machine can push it past the 5s default.
vi.setConfig({ testTimeout: 20_000 });

// jsdom has no matchMedia or clipboard; specs spy on these as they would in a browser.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

if (!navigator.clipboard) {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => Promise.resolve() },
    configurable: true,
  });
}

if (!window.ResizeObserver) {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Jasmine restored spies after every spec; keep that so a spy never leaks into the next test.
afterEach(() => vi.restoreAllMocks());
