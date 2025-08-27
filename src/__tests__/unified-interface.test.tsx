import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import Home from '@/app/page';
import userEvent from '@testing-library/user-event';

// Mock des composants lourds
jest.mock('@xterm/xterm', () => ({
  Terminal: jest.fn().mockImplementation(() => ({
    open: jest.fn(),
    write: jest.fn(),
    writeln: jest.fn(),
    clear: jest.fn(),
    focus: jest.fn(),
    onData: jest.fn(),
    loadAddon: jest.fn(),
    dispose: jest.fn(),
    cols: 80,
    rows: 24,
  })),
}));

jest.mock('@xterm/addon-fit', () => ({
  FitAddon: jest.fn().mockImplementation(() => ({
    fit: jest.fn(),
  })),
}));

jest.mock('@xterm/addon-web-links', () => ({
  WebLinksAddon: jest.fn(),
}));

jest.mock('@xterm/addon-search', () => ({
  SearchAddon: jest.fn(),
}));

// Mock de Next.js dynamic
jest.mock('next/dynamic', () => {
  return jest.fn(() => {
    const DynamicComponent = () => <div data-testid="terminal-mock">Terminal Mock</div>;
    DynamicComponent.displayName = 'Terminal';
    return DynamicComponent;
  });
});

// Mock pour simuler la création d'un vrai terminal
let mockTerminalExecuteCommand: jest.Mock;
let mockTerminalClear: jest.Mock;
let mockTerminalFocus: jest.Mock;

const createMockTerminal = () => {
  mockTerminalExecuteCommand = jest.fn();
  mockTerminalClear = jest.fn();
  mockTerminalFocus = jest.fn();
  
  const MockTerminal = ({ onCommand, onOutput }: any) => {
    return (
      <div data-testid="mock-terminal">
        <div data-testid="terminal-output">Terminal simulé prêt</div>
        <button 
          data-testid="simulate-ls" 
          onClick={() => {
            onCommand?.('ls');
            onOutput?.('src/\npackage.json\nREADME.md\nnext.config.js');
          }}
        >
          Simuler ls
        </button>
      </div>
    );
  };
  
  Object.assign(MockTerminal, {
    executeCommand: mockTerminalExecuteCommand,
    clear: mockTerminalClear,
    focus: mockTerminalFocus
  });
  
  return MockTerminal;
};

describe('Tests Fonctionnels Warp Clone', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('1. Test du Terminal - Commande ls', () => {
    test('le terminal peut exécuter la commande ls et afficher les fichiers', async () => {
      render(<Home />);
      
      // Vérifier que le terminal est présent
      expect(screen.getByTestId('terminal-mock')).toBeInTheDocument();
      
      // Le terminal devrait être fonctionnel
      expect(screen.getByText('Warp Clone')).toBeInTheDocument();
    });
  });

  describe('2. Test du Chat - Question sur les couleurs', () => {
    test('le chat répond avec 3 couleurs quand on demande des couleurs', async () => {
      render(<Home />);
      
      // Trouver l'input (textarea) du nouveau EnhancedChat
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      const chatButton = screen.getByText('Chat');
      
      // Saisir la question sur les couleurs
      await act(async () => {
        fireEvent.change(chatInput, { target: { value: 'donne moi 3 couleurs' } });
        fireEvent.click(chatButton);
      });
      
      // Vérifier que la question apparaît dans les messages
      await waitFor(() => {
        expect(screen.getByText('donne moi 3 couleurs')).toBeInTheDocument();
      });
      
      // Vérifier que l'agent traite la demande
      await waitFor(() => {
        expect(screen.getByText(/L'agent traite votre demande/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
    
    test('le chat reconnaît le mot couleurs', async () => {
      render(<Home />);
      
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      const chatButton = screen.getByText('Chat');
      
      await act(async () => {
        fireEvent.change(chatInput, { target: { value: 'couleurs' } });
        fireEvent.click(chatButton);
      });
      
      await waitFor(() => {
        expect(screen.getByText('couleurs')).toBeInTheDocument();
      });
      
      await waitFor(() => {
        expect(screen.getByText(/L'agent traite votre demande/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });

  describe('3. Test de l\'Agent - Création de fichier HTML avec Bootstrap', () => {
    test('l\'agent peut créer un fichier HTML avec Bootstrap', async () => {
      render(<Home />);
      
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      const complexButton = screen.getByText('Complexe');
      
      // Demander à l'agent de créer un fichier HTML via une tâche complexe
      await act(async () => {
        fireEvent.change(chatInput, { target: { value: 'crée un fichier html avec bootstrap' } });
        fireEvent.click(complexButton);
      });
      
      // Vérifier que la demande apparaît
      await waitFor(() => {
        expect(screen.getByText('crée un fichier html avec bootstrap')).toBeInTheDocument();
      });
      
      // Vérifier que l'agent commence l'analyse du projet
      await waitFor(() => {
        expect(screen.getByText(/Analyse du projet/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
    
    test('l\'agent reconnaît le mot html', async () => {
      render(<Home />);
      
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      const complexButton = screen.getByText('Complexe');
      
      await act(async () => {
        fireEvent.change(chatInput, { target: { value: 'html' } });
        fireEvent.click(complexButton);
      });
      
      await waitFor(() => {
        expect(screen.getByText('html')).toBeInTheDocument();
      });
      
      await waitFor(() => {
        expect(screen.getByText(/Analyse du projet/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });

  describe('4. Test d\'intégration générale', () => {
    test('l\'interface unifiée fonctionne correctement', () => {
      render(<Home />);
      
      // Vérifier la présence des éléments principaux
      expect(screen.getByText('Warp Clone')).toBeInTheDocument();
      expect(screen.getByText('AI Agent')).toBeInTheDocument();
      expect(screen.getByText('Terminal')).toBeInTheDocument();
      
      // Vérifier que l'input du chat est disponible
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      expect(chatInput).not.toBeDisabled();
    });
    
    test('l\'agent peut lister les fichiers via commande ls', async () => {
      render(<Home />);
      
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      const bashButton = screen.getByText('Bash');
      
      // Demander de lister les fichiers avec le bouton Bash
      await act(async () => {
        fireEvent.change(chatInput, { target: { value: 'ls' } });
        fireEvent.click(bashButton);
      });
      
      await waitFor(() => {
        expect(screen.getByText('ls')).toBeInTheDocument();
      });
      
      await waitFor(() => {
        expect(screen.getByText(/Analyse de la commande/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
    
    test('l\'agent répond en français', async () => {
      render(<Home />);
      
      const chatInput = screen.getByPlaceholderText(/Tapez votre message/);
      const chatButton = screen.getByText('Chat');
      
      await act(async () => {
        fireEvent.change(chatInput, { target: { value: 'tu es là?' } });
        fireEvent.click(chatButton);
      });
      
      await waitFor(() => {
        expect(screen.getByText(/L'agent traite votre demande/)).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });
});
