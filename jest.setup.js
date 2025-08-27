import '@testing-library/jest-dom'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}))

// Mock xterm
jest.mock('@xterm/xterm', () => ({
  Terminal: jest.fn(() => ({
    open: jest.fn(),
    write: jest.fn(),
    writeln: jest.fn(),
    onKey: jest.fn(),
    onData: jest.fn(),
    dispose: jest.fn(),
    loadAddon: jest.fn(),
  }))
}))

jest.mock('@xterm/addon-fit', () => ({
  FitAddon: jest.fn(() => ({
    fit: jest.fn(),
    activate: jest.fn(),
    dispose: jest.fn(),
  }))
}))

jest.mock('@xterm/addon-web-links', () => ({
  WebLinksAddon: jest.fn(() => ({
    activate: jest.fn(),
    dispose: jest.fn(),
  }))
}))

jest.mock('@xterm/addon-search', () => ({
  SearchAddon: jest.fn(() => ({
    activate: jest.fn(),
    dispose: jest.fn(),
    findNext: jest.fn(),
    findPrevious: jest.fn(),
  }))
}))

// Mock Socket.IO
jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    connected: true,
  }))
}))

// Mock CSS imports
jest.mock('@xterm/xterm/css/xterm.css', () => ({}))

// Mock de l'API Fetch pour les tests DeepSeek
global.fetch = jest.fn();

// Mock des variables d'environnement
process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY = 'test-api-key-12345';

// Mock console pour éviter les logs pendant les tests
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn()
};

// Mock du TextDecoder pour les tests de streaming
if (typeof TextDecoder === 'undefined') {
  global.TextDecoder = jest.fn(() => ({
    decode: jest.fn((input) => 'data: {"choices":[{"delta":{"content":"test"}}]}\n\n')
  }));
}

// Mock du TextEncoder pour les tests
if (typeof TextEncoder === 'undefined') {
  global.TextEncoder = jest.fn(() => ({
    encode: jest.fn((input) => new Uint8Array([116, 101, 115, 116])) // 'test'
  }));
}

// Reset tous les mocks avant chaque test
beforeEach(() => {
  jest.clearAllMocks();
  if (global.fetch) {
    global.fetch.mockClear();
  }
});

// Helpers pour les tests
global.testHelpers = {
  // Mock d'une réponse API DeepSeek réussie
  mockDeepSeekResponse: (content, streaming = false) => {
    if (streaming) {
      const mockReader = {
        read: jest.fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: {"choices":[{"delta":{"content":"${content}"}}]}\n\n`)
          })
          .mockResolvedValueOnce({ done: true })
      };
      
      global.fetch.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader }
      });
    } else {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{
            message: { content }
          }]
        })
      });
    }
  },

  // Mock d'une erreur API DeepSeek
  mockDeepSeekError: (status = 500, message = 'API Error') => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status,
      text: async () => message
    });
  },

  // Mock d'une commande bash extractible
  mockBashResponse: (command) => {
    const content = `Pour accomplir cela, vous pouvez utiliser:\n\`\`\`bash\n${command}\n\`\`\``;
    return content;
  },

  // Mock d'un plan TDD complexe
  mockComplexResponse: (projectName) => {
    return `# Plan TDD pour ${projectName}\n\n## Étape 1: Configuration\n\`\`\`bash\nnpm init -y\nnpm install --save-dev jest\n\`\`\`\n\n## Étape 2: Tests\nCréer les tests unitaires...`;
  },

  // Générateur de messages de test
  generateTestMessage: (type = 'user', content = 'test message') => ({
    id: Date.now().toString(),
    type,
    content,
    timestamp: new Date(),
    requestType: type === 'user' ? 'general' : undefined
  }),

  // Mock du terminal pour les tests d'intégration
  mockTerminal: {
    executeCommand: jest.fn(),
    getOutput: jest.fn(() => 'mocked terminal output'),
    isConnected: jest.fn(() => true)
  },

  // Mock des fonctions de mémoire
  mockMemory: {
    store: jest.fn(),
    retrieve: jest.fn(() => []),
    search: jest.fn(() => [])
  },

  // Mock des fonctions MCP File
  mockFileMCP: {
    listFiles: jest.fn(() => ['file1.js', 'file2.ts']),
    readFile: jest.fn(() => 'file content'),
    analyzeCodebase: jest.fn(() => ({ files: [], structure: {} })),
  },

  // Mock des fonctions MCP Web
  mockWebMCP: {
    search: jest.fn(() => [{ title: 'Test Result', url: 'http://test.com', content: 'test content' }]),
    scrape: jest.fn(() => 'scraped content')
  }
};

// Global test utilities
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
})
