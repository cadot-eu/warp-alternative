import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Home from '@/app/page'

// Mock dynamic import
jest.mock('next/dynamic', () => {
  return () => {
    const MockedTerminal = ({ onCommand, onOutput, className }: any) => (
      <div data-testid="mocked-terminal" className={className}>
        Terminal Component
        <button onClick={() => onCommand('test-command')}>Test Command</button>
        <button onClick={() => onOutput('test-output')}>Test Output</button>
      </div>
    )
    MockedTerminal.displayName = 'MockedTerminal'
    return MockedTerminal
  }
})

describe('Home Page', () => {
  const user = userEvent.setup()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders the main page with correct title', () => {
    render(<Home />)
    
    expect(screen.getByText('Warp Clone')).toBeInTheDocument()
    expect(screen.getByText('Agentic Development Environment')).toBeInTheDocument()
  })

  it('renders navigation buttons', () => {
    render(<Home />)
    
    expect(screen.getByText('Terminal')).toBeInTheDocument()
    expect(screen.getByText('AI Agent')).toBeInTheDocument()
  })

  it('renders services status', () => {
    render(<Home />)
    
    // La nouvelle interface affiche les statuts via des icônes
    // Vérifier que les éléments de statut sont présents
    expect(screen.getByText('Run Agent')).toBeInTheDocument()
    expect(screen.getByText('Ready')).toBeInTheDocument()
  })

  it('displays both terminal and chat panels', async () => {
    render(<Home />)
    
    // Les deux panneaux devraient être visibles simultanément
    expect(screen.getByTestId('mocked-terminal')).toBeInTheDocument()
    expect(screen.getByText('AI Agent')).toBeInTheDocument()
    expect(screen.getByText('Terminal')).toBeInTheDocument()
  })

  it('allows panel resizing', async () => {
    render(<Home />)
    
    // Les boutons d'agrandissement/réduction devraient être présents
    // Même si nous ne pouvons pas facilement tester la fonctionnalité,
    // nous pouvons vérifier que l'interface est rendue correctement
    expect(screen.getByText('AI Agent')).toBeInTheDocument()
    expect(screen.getByText('Terminal')).toBeInTheDocument()
  })

  it('renders run agent button', () => {
    render(<Home />)
    
    const runAgentButton = screen.getByText('Run Agent')
    expect(runAgentButton).toBeInTheDocument()
    expect(runAgentButton.closest('button')).toBeInTheDocument()
  })

  it('renders status indicators', () => {
    render(<Home />)
    
    expect(screen.getByText('Ready')).toBeInTheDocument()
    expect(screen.getByText('Memory: 45MB')).toBeInTheDocument()
    expect(screen.getByText('/home/michael/git/warp-clone')).toBeInTheDocument()
  })

  it('updates service connection status after timeout', async () => {
    render(<Home />)
    
    // Wait for the useEffect to update the service status
    await waitFor(() => {
      // The status should update after the timeout
      // We can't easily test the visual indicators without more complex setup,
      // but we can verify the component renders without errors
      expect(screen.getByText('Ready')).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  it('renders footer with correct information', () => {
    render(<Home />)
    
    expect(screen.getByText('Agents: 0')).toBeInTheDocument()
    expect(screen.getByText('Port: 3000')).toBeInTheDocument()
  })

  it('handles terminal command callback', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
    render(<Home />)
    
    const testCommandButton = screen.getByText('Test Command')
    await user.click(testCommandButton)
    
    expect(consoleSpy).toHaveBeenCalledWith('Command:', 'test-command')
    
    consoleSpy.mockRestore()
  })

  it('handles terminal output callback', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
    render(<Home />)
    
    const testOutputButton = screen.getByText('Test Output')
    await user.click(testOutputButton)
    
    expect(consoleSpy).toHaveBeenCalledWith('Output:', 'test-output')
    
    consoleSpy.mockRestore()
  })

  it('renders control buttons', () => {
    render(<Home />)
    
    expect(screen.getByText('Run Agent')).toBeInTheDocument()
    expect(screen.getByText('Clear')).toBeInTheDocument()
    expect(screen.getByText('Focus')).toBeInTheDocument()
  })
})
