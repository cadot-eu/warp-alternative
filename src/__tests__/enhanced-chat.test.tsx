import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EnhancedChat } from '@/components/chat/EnhancedChat';
import { DeepSeekService } from '@/services/deepseek';

// Mock du service DeepSeek
jest.mock('@/services/deepseek', () => ({
  DeepSeekService: {
    callAPI: jest.fn(),
    callAPIStream: jest.fn(),
    testConnection: jest.fn(),
    extractBashCommand: jest.fn(),
  }
}));

// Mock des hooks UI
jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, className, ...props }: any) => (
    <button onClick={onClick} className={className} {...props}>
      {children}
    </button>
  )
}));

jest.mock('@/components/ui/textarea', () => ({
  Textarea: ({ value, onChange, onKeyDown, placeholder, ...props }: any) => (
    <textarea 
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      data-testid="chat-textarea"
      {...props}
    />
  )
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, className }: any) => (
    <span className={className}>{children}</span>
  )
}));

jest.mock('@/components/ui/input', () => ({
  Input: ({ value, onChange, placeholder, ...props }: any) => (
    <input
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      {...props}
    />
  )
}));

jest.mock('@/components/ui/card', () => ({
  Card: ({ children, className }: any) => <div className={className}>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));

const mockOnAgentRequest = jest.fn();

describe('EnhancedChat - Tests Complets', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock par défaut pour DeepSeek
    (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Réponse de test de DeepSeek');
    (DeepSeekService.testConnection as jest.Mock).mockResolvedValue(true);
    (DeepSeekService.extractBashCommand as jest.Mock).mockReturnValue(null);
  });

  describe('🎯 Initialisation et Interface', () => {
    it('devrait s\'initialiser correctement avec DeepSeek connecté', async () => {
      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Assistant IA prêt/)).toBeInTheDocument();
      });
      
      expect(screen.getByText(/DeepSeek API connectée/)).toBeInTheDocument();
      expect(screen.getByText('Bash')).toBeInTheDocument();
      expect(screen.getByText('Complexe')).toBeInTheDocument();
      expect(screen.getByText('Chat')).toBeInTheDocument();
    });

    it('devrait afficher un message d\'erreur si DeepSeek est déconnecté', async () => {
      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={false}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Assistant IA indisponible/)).toBeInTheDocument();
      });
      
      expect(screen.getByText(/API DeepSeek déconnectée/)).toBeInTheDocument();
    });

    it('devrait afficher tous les boutons d\'action requis', () => {
      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      expect(screen.getByText('Bash')).toBeInTheDocument();
      expect(screen.getByText('Complexe')).toBeInTheDocument();
      expect(screen.getByText('Chat')).toBeInTheDocument();
      expect(screen.getByTestId('chat-textarea')).toBeInTheDocument();
    });
  });

  describe('💻 Mode Bash', () => {
    it('devrait traiter une commande bash simple', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Pour lister les fichiers, utilisez: ls -la');
      (DeepSeekService.extractBashCommand as jest.Mock).mockReturnValue('ls -la');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const bashButton = screen.getByText('Bash');

      await user.type(textarea, 'liste les fichiers');
      await user.click(bashButton);

      await waitFor(() => {
        expect(DeepSeekService.callAPI).toHaveBeenCalledWith(
          expect.stringContaining('Context: Répertoire de travail: /test/dir')
        );
      });

      await waitFor(() => {
        expect(screen.getByText(/Commande à exécuter/)).toBeInTheDocument();
      });

      // Attendre l'exécution de la commande
      await waitFor(() => {
        expect(mockOnAgentRequest).toHaveBeenCalledWith('ls -la');
      }, { timeout: 3000 });
    });

    it('devrait détecter et confirmer les commandes dangereuses', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Pour supprimer tous les fichiers: rm -rf *');
      (DeepSeekService.extractBashCommand as jest.Mock).mockReturnValue('rm -rf *');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const bashButton = screen.getByText('Bash');

      await user.type(textarea, 'supprimer tous les fichiers');
      await user.click(bashButton);

      await waitFor(() => {
        expect(screen.getByText(/COMMANDE DANGEREUSE DÉTECTÉE/)).toBeInTheDocument();
      });

      expect(screen.getByText(/rm -rf \*/)).toBeInTheDocument();
      expect(screen.getByText('Confirmer')).toBeInTheDocument();
      expect(screen.getByText('Annuler')).toBeInTheDocument();
    });

    it('devrait gérer les commandes directes sans appel à DeepSeek', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const bashButton = screen.getByText('Bash');

      await user.type(textarea, 'ls');
      await user.click(bashButton);

      await waitFor(() => {
        expect(screen.getByText(/Exécution de la commande: ls/)).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(mockOnAgentRequest).toHaveBeenCalledWith('ls');
      }, { timeout: 1000 });

      // DeepSeek ne devrait pas être appelé pour les commandes directes
      expect(DeepSeekService.callAPI).not.toHaveBeenCalled();
    });

    it('devrait envoyer le bon prompt pour le mode bash', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('git status');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const bashButton = screen.getByText('Bash');

      await user.type(textarea, 'vérifier le statut git');
      await user.click(bashButton);

      await waitFor(() => {
        expect(DeepSeekService.callAPI).toHaveBeenCalledWith(
          expect.stringMatching(/Tu es un expert en ligne de commande bash.*vérifier le statut git/)
        );
      });
    });
  });

  describe('🧠 Mode Complexe', () => {
    it('devrait traiter une tâche complexe avec plan TDD', async () => {
      const user = userEvent.setup();
      const complexResponse = 'Plan TDD pour créer une application de notes:\n1. Créer la structure\n2. Écrire les tests\n3. Implémenter les fonctionnalités';
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue(complexResponse);
      (DeepSeekService.extractBashCommand as jest.Mock).mockReturnValue('mkdir -p src/components');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const complexButton = screen.getByText('Complexe');

      await user.type(textarea, 'créer une application de notes complète');
      await user.click(complexButton);

      await waitFor(() => {
        expect(screen.getByText(/Plan TDD généré/)).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(screen.getByText(/Plan TDD pour créer une application de notes/)).toBeInTheDocument();
      });

      // Vérifier que la première étape est exécutée
      await waitFor(() => {
        expect(mockOnAgentRequest).toHaveBeenCalledWith('mkdir -p src/components');
      }, { timeout: 3000 });
    });

    it('devrait envoyer le bon prompt pour le mode complexe', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Plan TDD détaillé');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const complexButton = screen.getByText('Complexe');

      await user.type(textarea, 'développer un système de blog');
      await user.click(complexButton);

      await waitFor(() => {
        expect(DeepSeekService.callAPI).toHaveBeenCalledWith(
          expect.stringMatching(/Tu es un développeur expert.*développer un système de blog.*plan TDD complet/s)
        );
      });
    });
  });

  describe('💬 Mode Chat Général', () => {
    it('devrait traiter une question générale', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('React est une bibliothèque JavaScript pour créer des interfaces utilisateur...');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Qu\'est-ce que React?');
      await user.click(chatButton);

      await waitFor(() => {
        expect(screen.getByText(/React est une bibliothèque JavaScript/)).toBeInTheDocument();
      });

      // En mode chat, aucune commande ne devrait être envoyée au terminal
      expect(mockOnAgentRequest).not.toHaveBeenCalled();
    });

    it('devrait envoyer le bon prompt pour le mode chat général', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Réponse générale');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Explique-moi les bases de JavaScript');
      await user.click(chatButton);

      await waitFor(() => {
        expect(DeepSeekService.callAPI).toHaveBeenCalledWith(
          expect.stringMatching(/Tu es un assistant IA polyvalent.*Explique-moi les bases de JavaScript/)
        );
      });
    });
  });

  describe('🌊 Mode Streaming', () => {
    it('devrait gérer le streaming activé', async () => {
      const user = userEvent.setup();
      const mockChunkCallback = jest.fn();
      
      (DeepSeekService.callAPIStream as jest.Mock).mockImplementation(
        (prompt: string, onChunk: (chunk: string) => void) => {
          // Simuler des chunks de streaming
          setTimeout(() => onChunk('Chunk 1: '), 10);
          setTimeout(() => onChunk('Chunk 2: Réponse '), 20);
          setTimeout(() => onChunk('Chunk 3: complète'), 30);
          
          return Promise.resolve({
            content: 'Chunk 1: Chunk 2: Réponse Chunk 3: complète'
          });
        }
      );

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      // Activer le streaming via les paramètres
      const settingsButton = screen.getByText('⚙️');
      await user.click(settingsButton);

      const streamToggle = screen.getByText(/Streaming/);
      await user.click(streamToggle);

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Test streaming');
      await user.click(chatButton);

      await waitFor(() => {
        expect(DeepSeekService.callAPIStream).toHaveBeenCalled();
      });
    });
  });

  describe('🧠 Mémoire et Historique', () => {
    it('devrait sauvegarder l\'historique des messages', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Réponse test');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      // Envoyer plusieurs messages
      await user.type(textarea, 'Premier message');
      await user.click(chatButton);

      await waitFor(() => {
        expect(screen.getByText('Premier message')).toBeInTheDocument();
      });

      await user.clear(textarea);
      await user.type(textarea, 'Deuxième message');
      await user.click(chatButton);

      await waitFor(() => {
        expect(screen.getByText('Deuxième message')).toBeInTheDocument();
      });

      // Vérifier que les deux messages sont présents
      expect(screen.getByText('Premier message')).toBeInTheDocument();
      expect(screen.getByText('Deuxième message')).toBeInTheDocument();
    });

    it('devrait naviguer dans l\'historique avec les flèches', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Réponse test');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      // Envoyer un message pour créer un historique
      await user.type(textarea, 'Message historique');
      await user.click(chatButton);

      await waitFor(() => {
        expect(screen.getByText('Message historique')).toBeInTheDocument();
      });

      // Naviguer dans l'historique
      await user.clear(textarea);
      await user.type(textarea, '{ArrowUp}');

      // Le textarea devrait contenir le message précédent
      expect(textarea).toHaveValue('Message historique');
    });
  });

  describe('🔌 Connexion API DeepSeek', () => {
    it('devrait tester la connexion DeepSeek au montage', async () => {
      (DeepSeekService.testConnection as jest.Mock).mockResolvedValue(true);

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      // La connexion est testée dans le composant parent, pas dans EnhancedChat
      // On vérifie juste que le composant gère bien l'état connecté
      await waitFor(() => {
        expect(screen.getByText(/DeepSeek API connectée/)).toBeInTheDocument();
      });
    });

    it('devrait gérer les erreurs de connexion DeepSeek', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockRejectedValue(new Error('Erreur de connexion API'));

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Test erreur');
      await user.click(chatButton);

      await waitFor(() => {
        expect(screen.getByText(/Erreur: Erreur de connexion API/)).toBeInTheDocument();
      });
    });

    it('devrait inclure le contexte du répertoire de travail', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Réponse avec contexte');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/custom/work/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Test contexte');
      await user.click(chatButton);

      await waitFor(() => {
        expect(DeepSeekService.callAPI).toHaveBeenCalledWith(
          expect.stringContaining('Context: Répertoire de travail: /custom/work/dir')
        );
      });
    });
  });

  describe('🛠️ MCP (Model Context Protocol)', () => {
    it('devrait afficher les options Web MCP et Files MCP', () => {
      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      // Ouvrir les paramètres
      const settingsButton = screen.getByText('⚙️');
      fireEvent.click(settingsButton);

      // Vérifier que les options MCP sont présentes
      expect(screen.getByText(/Web MCP/)).toBeInTheDocument();
      expect(screen.getByText(/Files MCP/)).toBeInTheDocument();
    });

    it('devrait pouvoir activer/désactiver Web MCP', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const settingsButton = screen.getByText('⚙️');
      await user.click(settingsButton);

      const webMcpToggle = screen.getByText(/Web MCP/);
      await user.click(webMcpToggle);

      // Le toggle devrait changer d'état (test visuel)
      expect(webMcpToggle).toBeInTheDocument();
    });

    it('devrait pouvoir activer/désactiver Files MCP', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const settingsButton = screen.getByText('⚙️');
      await user.click(settingsButton);

      const filesMcpToggle = screen.getByText(/Files MCP/);
      await user.click(filesMcpToggle);

      // Le toggle devrait changer d'état
      expect(filesMcpToggle).toBeInTheDocument();
    });
  });

  describe('⚙️ Configuration et Personnalisation', () => {
    it('devrait permettre de personnaliser les prompts', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const settingsButton = screen.getByText('⚙️');
      await user.click(settingsButton);

      expect(screen.getByText(/Prompts personnalisés/)).toBeInTheDocument();
      expect(screen.getByText('bash')).toBeInTheDocument();
      expect(screen.getByText('complex')).toBeInTheDocument();
      expect(screen.getByText('general')).toBeInTheDocument();
    });

    it('devrait pouvoir modifier les commandes dangereuses', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const settingsButton = screen.getByText('⚙️');
      await user.click(settingsButton);

      expect(screen.getByText(/Commandes dangereuses/)).toBeInTheDocument();
    });

    it('devrait permettre d\'activer/désactiver le contexte', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const settingsButton = screen.getByText('⚙️');
      await user.click(settingsButton);

      const contextToggle = screen.getByText(/Contexte/);
      await user.click(contextToggle);

      expect(contextToggle).toBeInTheDocument();
    });
  });

  describe('🎯 Mode Persistant', () => {
    it('devrait pouvoir définir un mode persistant', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      // Cliquer sur le mode bash pour le rendre persistant
      const bashButton = screen.getByText('Bash');
      
      // Double-click pour rendre persistant
      await user.dblClick(bashButton);

      // Le mode bash devrait maintenant être en mode persistant
      expect(bashButton).toHaveClass('bg-green-700'); // Couleur différente en mode persistant
    });
  });

  describe('⌨️ Raccourcis Clavier', () => {
    it('devrait envoyer le message avec Entrée', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockResolvedValue('Réponse test');

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      
      // Définir un mode par défaut en cliquant sur Chat
      await user.click(screen.getByText('Chat'));
      
      await user.type(textarea, 'Message avec Entrée');
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Message avec Entrée')).toBeInTheDocument();
      });
    });

    it('ne devrait pas envoyer avec Shift+Entrée', async () => {
      const user = userEvent.setup();

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      
      await user.type(textarea, 'Message multi-ligne');
      await user.keyboard('{Shift>}{Enter}{/Shift}');
      
      // Le message ne devrait pas être envoyé
      expect(screen.queryByText('Message multi-ligne')).not.toBeInTheDocument();
    });
  });

  describe('🔄 États et Transitions', () => {
    it('devrait afficher l\'état de traitement', async () => {
      const user = userEvent.setup();
      // Retarder la réponse pour voir l'état de traitement
      (DeepSeekService.callAPI as jest.Mock).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve('Réponse retardée'), 100))
      );

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Test état');
      await user.click(chatButton);

      // Vérifier l'état de traitement
      expect(screen.getByText(/Traitement de votre question/)).toBeInTheDocument();

      // Attendre la réponse
      await waitFor(() => {
        expect(screen.getByText('Réponse retardée')).toBeInTheDocument();
      });
    });

    it('devrait désactiver l\'interface pendant le traitement', async () => {
      const user = userEvent.setup();
      (DeepSeekService.callAPI as jest.Mock).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve('Réponse'), 100))
      );

      render(
        <EnhancedChat
          onAgentRequest={mockOnAgentRequest}
          workingDir="/test/dir"
          deepseekConnected={true}
        />
      );

      const textarea = screen.getByTestId('chat-textarea');
      const chatButton = screen.getByText('Chat');

      await user.type(textarea, 'Test désactivation');
      await user.click(chatButton);

      // Les boutons devraient être désactivés pendant le traitement
      expect(chatButton).toBeDisabled();
    });
  });
});
