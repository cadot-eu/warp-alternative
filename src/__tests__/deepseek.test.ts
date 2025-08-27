import { DeepSeekService } from '@/services/deepseek';

describe('DeepSeekService', () => {
  beforeEach(() => {
    // Reset les mocks avant chaque test
    jest.clearAllMocks();
    global.fetch.mockClear();
  });

  describe('callAPI', () => {
    it('devrait faire un appel API réussi et retourner le contenu', async () => {
      // Arrange
      const expectedContent = 'Voici la réponse de DeepSeek';
      global.testHelpers.mockDeepSeekResponse(expectedContent);

      // Act
      const result = await DeepSeekService.callAPI('Test prompt');

      // Assert
      expect(result).toBe(expectedContent);
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(global.fetch).toHaveBeenCalledWith('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-api-key-12345',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{
            role: 'user',
            content: 'Test prompt'
          }],
          temperature: 0.3,
          max_tokens: 1500
        })
      });
    });

    it('devrait gérer les erreurs de clé API manquante', async () => {
      // Arrange
      const originalApiKey = process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY;
      delete process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY;

      // Act & Assert
      await expect(DeepSeekService.callAPI('Test prompt')).rejects.toThrow(
        'Clé API DeepSeek manquante. Veuillez configurer NEXT_PUBLIC_DEEPSEEK_API_KEY.'
      );

      // Restore
      process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY = originalApiKey;
    });

    it('devrait gérer les erreurs HTTP de l\'API', async () => {
      // Arrange
      global.testHelpers.mockDeepSeekError(401, 'Unauthorized');

      // Act & Assert
      await expect(DeepSeekService.callAPI('Test prompt')).rejects.toThrow(
        'Erreur API DeepSeek (401): Unauthorized'
      );
    });

    it('devrait gérer les réponses vides de l\'API', async () => {
      // Arrange
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: []
        })
      });

      // Act & Assert
      await expect(DeepSeekService.callAPI('Test prompt')).rejects.toThrow(
        'Réponse vide de l\'API DeepSeek'
      );
    });

    it('devrait gérer les erreurs réseau', async () => {
      // Arrange
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      // Act & Assert
      await expect(DeepSeekService.callAPI('Test prompt')).rejects.toThrow('Network error');
    });
  });

  describe('testConnection', () => {
    it('devrait retourner true si la connexion fonctionne', async () => {
      // Arrange
      global.testHelpers.mockDeepSeekResponse('Hello response');

      // Act
      const result = await DeepSeekService.testConnection();

      // Assert
      expect(result).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.deepseek.com/v1/chat/completions',
        expect.objectContaining({
          body: expect.stringContaining('"content":"Hello"')
        })
      );
    });

    it('devrait retourner false si la connexion échoue', async () => {
      // Arrange
      global.testHelpers.mockDeepSeekError(500, 'Server error');

      // Act
      const result = await DeepSeekService.testConnection();

      // Assert
      expect(result).toBe(false);
    });

    it('devrait retourner false si la réponse est vide', async () => {
      // Arrange
      global.testHelpers.mockDeepSeekResponse('');

      // Act
      const result = await DeepSeekService.testConnection();

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('callAPIStream', () => {
    it('devrait traiter un streaming réussi avec chunks', async () => {
      // Arrange
      const onChunkMock = jest.fn();
      const expectedContent = 'Streaming response';
      
      const mockReader = {
        read: jest.fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: {"choices":[{"delta":{"content":"Streaming"}}]}\n\n`)
          })
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: {"choices":[{"delta":{"content":" response"}}]}\n\n`)
          })
          .mockResolvedValueOnce({ done: true }),
        releaseLock: jest.fn()
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader }
      });

      // Act
      const result = await DeepSeekService.callAPIStream('Test prompt', onChunkMock);

      // Assert
      expect(result.content).toBe('Streaming response');
      expect(onChunkMock).toHaveBeenCalledTimes(2);
      expect(onChunkMock).toHaveBeenNthCalledWith(1, 'Streaming');
      expect(onChunkMock).toHaveBeenNthCalledWith(2, ' response');
      expect(mockReader.releaseLock).toHaveBeenCalled();

      expect(global.fetch).toHaveBeenCalledWith('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-api-key-12345',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{
            role: 'user',
            content: 'Test prompt'
          }],
          temperature: 0.3,
          max_tokens: 1500,
          stream: true
        })
      });
    });

    it('devrait ignorer les chunks malformés', async () => {
      // Arrange
      const onChunkMock = jest.fn();
      
      const mockReader = {
        read: jest.fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: invalid_json\n\n`)
          })
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: {"choices":[{"delta":{"content":"Valid"}}]}\n\n`)
          })
          .mockResolvedValueOnce({ done: true }),
        releaseLock: jest.fn()
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader }
      });

      // Act
      const result = await DeepSeekService.callAPIStream('Test prompt', onChunkMock);

      // Assert
      expect(result.content).toBe('Valid');
      expect(onChunkMock).toHaveBeenCalledTimes(1);
      expect(onChunkMock).toHaveBeenCalledWith('Valid');
    });

    it('devrait gérer les erreurs de streaming HTTP', async () => {
      // Arrange
      const onChunkMock = jest.fn();
      global.testHelpers.mockDeepSeekError(403, 'Forbidden');

      // Act & Assert
      await expect(DeepSeekService.callAPIStream('Test prompt', onChunkMock)).rejects.toThrow(
        'Erreur API DeepSeek (403): Forbidden'
      );
      expect(onChunkMock).not.toHaveBeenCalled();
    });

    it('devrait extraire une commande bash du contenu streamé', async () => {
      // Arrange
      const onChunkMock = jest.fn();
      const commandContent = 'Pour lister les fichiers:\\n```bash\\nls -la\\n```';
      
      const mockReader = {
        read: jest.fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: {"choices":[{"delta":{"content":"${commandContent}"}}]}\n\n`)
          })
          .mockResolvedValueOnce({ done: true }),
        releaseLock: jest.fn()
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader }
      });

      // Act
      const result = await DeepSeekService.callAPIStream('Test prompt', onChunkMock);

      // Assert
      expect(result.content).toBe(commandContent);
      expect(result.command).toBe('ls -la');
    });

    it('devrait gérer l\'absence de reader dans le stream', async () => {
      // Arrange
      const onChunkMock = jest.fn();
      global.fetch.mockResolvedValueOnce({
        ok: true,
        body: null
      });

      // Act & Assert
      await expect(DeepSeekService.callAPIStream('Test prompt', onChunkMock)).rejects.toThrow(
        'Impossible de lire le stream de réponse'
      );
    });
  });

  describe('extractBashCommand', () => {
    it('devrait extraire une commande bash d\'un bloc de code markdown', () => {
      // Arrange
      const response = 'Voici la commande:\\n```bash\\nls -la\\n```';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBe('ls -la');
    });

    it('devrait extraire une commande d\'un bloc de code simple', () => {
      // Arrange
      const response = 'Utilisez:\\n```\\nnode --version\\n```';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBe('node --version');
    });

    it('devrait extraire une commande en backticks simples', () => {
      // Arrange
      const response = 'Tapez `git status` pour voir l\'état';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBe('git status');
    });

    it('devrait détecter une commande directe qui ressemble à bash', () => {
      // Arrange
      const response = 'npm install express\\necho "done"';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBe('npm install express');
    });

    it('devrait retourner null si aucune commande n\'est trouvée', () => {
      // Arrange
      const response = 'Ceci est juste du texte sans commande.';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBeNull();
    });

    it('devrait gérer les commandes avec pipes et chaînage', () => {
      // Arrange
      const response = 'ps aux | grep node && echo "processus trouvés"';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBe('ps aux | grep node && echo "processus trouvés"');
    });

    it('devrait prioriser les blocs markdown sur les commandes détectées', () => {
      // Arrange
      const response = 'ls -la\\n```bash\\ngit status\\n```\\necho "test"';

      // Act
      const result = DeepSeekService.extractBashCommand(response);

      // Assert
      expect(result).toBe('git status');
    });
  });

  describe('looksLikeBashCommand (méthode privée)', () => {
    // Tests via extractBashCommand qui utilise looksLikeBashCommand
    it('devrait reconnaître les commandes bash courantes', () => {
      const commands = ['ls', 'cd /home', 'grep pattern', 'find . -name', 'curl http://test.com'];
      
      commands.forEach(cmd => {
        const result = DeepSeekService.extractBashCommand(cmd);
        expect(result).toBe(cmd);
      });
    });

    it('devrait reconnaître les commandes avec pipes et opérateurs', () => {
      const commands = ['ls | wc -l', 'cmd1 && cmd2', 'test || fallback'];
      
      commands.forEach(cmd => {
        const result = DeepSeekService.extractBashCommand(cmd);
        expect(result).toBe(cmd);
      });
    });

    it('ne devrait pas reconnaître du texte normal comme commande', () => {
      const texts = ['hello world', 'this is normal text', 'not a command'];
      
      texts.forEach(text => {
        const result = DeepSeekService.extractBashCommand(text);
        expect(result).toBeNull();
      });
    });
  });

  describe('Intégration - Scénarios réels', () => {
    it('devrait gérer un workflow complet bash', async () => {
      // Arrange
      const bashResponse = global.testHelpers.mockBashResponse('npm test');
      global.testHelpers.mockDeepSeekResponse(bashResponse);

      // Act
      const result = await DeepSeekService.callAPI('How do I run tests?');
      const command = DeepSeekService.extractBashCommand(result);

      // Assert
      expect(command).toBe('npm test');
      expect(result).toContain('npm test');
    });

    it('devrait gérer un streaming avec commande extraite', async () => {
      // Arrange
      const onChunkMock = jest.fn();
      const bashContent = 'Pour installer:\\n```bash\\nnpm install\\n```';
      
      const mockReader = {
        read: jest.fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(`data: {"choices":[{"delta":{"content":"${bashContent}"}}]}\n\n`)
          })
          .mockResolvedValueOnce({ done: true }),
        releaseLock: jest.fn()
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader }
      });

      // Act
      const result = await DeepSeekService.callAPIStream('install dependencies', onChunkMock);

      // Assert
      expect(result.content).toBe(bashContent);
      expect(result.command).toBe('npm install');
      expect(onChunkMock).toHaveBeenCalledWith(bashContent);
    });
  });
});
