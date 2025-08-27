import { render, screen } from '@testing-library/react'
import Terminal from '@/components/terminal/Terminal'

// Mock xterm et ses addons
const mockTerminal = {
  open: jest.fn(),
  write: jest.fn(),
  writeln: jest.fn(),
  onKey: jest.fn(),
  onData: jest.fn(),
  dispose: jest.fn(),
  loadAddon: jest.fn(),
  focus: jest.fn(),
}

const mockFitAddon = {
  fit: jest.fn(),
  activate: jest.fn(),
  dispose: jest.fn(),
}

const mockWebLinksAddon = {
  activate: jest.fn(),
  dispose: jest.fn(),
}

const mockSearchAddon = {
  activate: jest.fn(),
  dispose: jest.fn(),
  findNext: jest.fn(),
  findPrevious: jest.fn(),
}

jest.mock('@xterm/xterm', () => ({
  Terminal: jest.fn(() => mockTerminal),
}))

jest.mock('@xterm/addon-fit', () => ({
  FitAddon: jest.fn(() => mockFitAddon),
}))

jest.mock('@xterm/addon-web-links', () => ({
  WebLinksAddon: jest.fn(() => mockWebLinksAddon),
}))

jest.mock('@xterm/addon-search', () => ({
  SearchAddon: jest.fn(() => mockSearchAddon),
}))

// Mock WebSocket
const mockWebSocket = {
  send: jest.fn(),
  close: jest.fn(),
  readyState: 1, // WebSocket.OPEN
  onopen: null,
  onmessage: null,
  onclose: null,
  onerror: null,
}

global.WebSocket = jest.fn(() => mockWebSocket) as any

describe('Terminal Component', () => {
  const mockOnCommand = jest.fn()
  const mockOnOutput = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders without crashing', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    expect(screen.getByTestId('terminal-container')).toBeInTheDocument()
  })

  it('applies correct className', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    const container = screen.getByTestId('terminal-container')
    expect(container).toHaveClass('test-class')
  })

  it('renders terminal without errors', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    // Just verify the component renders without throwing
    expect(screen.getByTestId('terminal-container')).toBeInTheDocument()
  })

  it('loads required addons', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    expect(mockTerminal.loadAddon).toHaveBeenCalledTimes(3)
    expect(mockTerminal.loadAddon).toHaveBeenCalledWith(mockFitAddon)
    expect(mockTerminal.loadAddon).toHaveBeenCalledWith(mockWebLinksAddon)
    expect(mockTerminal.loadAddon).toHaveBeenCalledWith(mockSearchAddon)
  })

  it('opens terminal and fits on mount', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    expect(mockTerminal.open).toHaveBeenCalled()
    expect(mockFitAddon.fit).toHaveBeenCalled()
  })

  it('initializes terminal correctly', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    // Vérifier que le terminal est rendu et focalisé
    expect(mockTerminal.focus).toHaveBeenCalled()
    expect(mockTerminal.writeln).toHaveBeenCalledWith('\x1b[32mWelcome to Warp Clone Terminal!\x1b[0m')
  })

  it('cleans up on unmount', () => {
    const { unmount } = render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    unmount()

    expect(mockTerminal.dispose).toHaveBeenCalled()
  })

  it('has correct default props structure', () => {
    render(
      <Terminal
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    // Should render without className
    expect(screen.getByTestId('terminal-container')).toBeInTheDocument()
  })

  it('renders terminal div element', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    const terminalDiv = screen.getByTestId('terminal-div')
    expect(terminalDiv).toBeInTheDocument()
  })

  it('renders terminal status', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    expect(screen.getByText('Local Terminal')).toBeInTheDocument()
    expect(screen.getByText(/bash/)).toBeInTheDocument()
  })

  it('renders Clear and Focus buttons', () => {
    render(
      <Terminal
        className="test-class"
        onCommand={mockOnCommand}
        onOutput={mockOnOutput}
      />
    )

    expect(screen.getByText('Clear')).toBeInTheDocument()
    expect(screen.getByText('Focus')).toBeInTheDocument()
  })
})
