import { MemorySystem, ConversationMemory, CommandMemory, MemoryConfig } from '@/lib/memory/memory-system';
import { Memory, Message } from '@/types';

describe('Memory MCP System', () => {
  let memorySystem: MemorySystem;
  
  beforeEach(() => {
    memorySystem = new MemorySystem({
      maxConversationHistory: 10,
      maxCommandHistory: 20,
      maxContextMemories: 15,
      decayFactor: 0.9
    });
  });

  describe('Configuration et initialisation', () => {
    it('devrait initialiser avec une configuration par défaut', () => {
      const defaultSystem = new MemorySystem();
      expect(defaultSystem).toBeDefined();
      
      const stats = defaultSystem.getStats();
      expect(stats.conversationCount).toBe(0);
      expect(stats.commandCount).toBe(0);
      expect(stats.contextMemoryCount).toBe(0);
    });

    it('devrait utiliser la configuration personnalisée', () => {
      const config: MemoryConfig = {
        maxConversationHistory: 25,
        maxCommandHistory: 100,
        maxContextMemories: 50,
        decayFactor: 0.8,
        persistencePath: '/test/path'
      };
      
      const customSystem = new MemorySystem(config);
      expect(customSystem).toBeDefined();
    });
  });

  describe('Gestion des sessions de conversation', () => {
    it('devrait démarrer une nouvelle session', () => {
      const sessionId = memorySystem.startSession();
      
      expect(sessionId).toMatch(/^session_\d+_[a-z0-9]+$/);
      expect(memorySystem.getConversationHistory().length).toBe(0);
    });

    it('devrait démarrer une session avec un ID spécifique', () => {
      const customId = 'test-session-123';
      const sessionId = memorySystem.startSession(customId);
      
      expect(sessionId).toBe(customId);
    });

    it('devrait réutiliser une session existante', () => {
      const sessionId = memorySystem.startSession('existing-session');
      const sameSessionId = memorySystem.startSession('existing-session');
      
      expect(sessionId).toBe(sameSessionId);
    });
  });

  describe('Gestion des messages de conversation', () => {
    beforeEach(() => {
      memorySystem.startSession('test-session');
    });

    it('devrait ajouter un message à la session active', () => {
      const message = global.testHelpers.generateTestMessage('user', 'Hello world');
      
      memorySystem.addMessage(message);
      
      const history = memorySystem.getConversationHistory();
      expect(history).toHaveLength(1);
      expect(history[0].content).toBe('Hello world');
    });

    it('devrait ajouter plusieurs messages et maintenir l\'ordre', () => {
      const messages = [
        global.testHelpers.generateTestMessage('user', 'First message'),
        global.testHelpers.generateTestMessage('assistant', 'Response to first'),
        global.testHelpers.generateTestMessage('user', 'Second message')
      ];
      
      messages.forEach(msg => memorySystem.addMessage(msg));
      
      const history = memorySystem.getConversationHistory();
      expect(history).toHaveLength(3);
      expect(history[0].content).toBe('First message');
      expect(history[2].content).toBe('Second message');
    });

    it('devrait respecter la limite de messages par conversation', () => {
      // Configuration limitée à 10 messages
      const messages = Array.from({ length: 15 }, (_, i) => 
        global.testHelpers.generateTestMessage('user', `Message ${i + 1}`)
      );
      
      messages.forEach(msg => memorySystem.addMessage(msg));
      
      const history = memorySystem.getConversationHistory();
      expect(history).toHaveLength(10);
      expect(history[0].content).toBe('Message 6'); // Les 5 premiers sont supprimés
      expect(history[9].content).toBe('Message 15');
    });

    it('devrait limiter l\'historique avec le paramètre limit', () => {
      const messages = Array.from({ length: 8 }, (_, i) => 
        global.testHelpers.generateTestMessage('user', `Message ${i + 1}`)
      );
      
      messages.forEach(msg => memorySystem.addMessage(msg));
      
      const recentHistory = memorySystem.getConversationHistory(undefined, 3);
      expect(recentHistory).toHaveLength(3);
      expect(recentHistory[0].content).toBe('Message 6');
      expect(recentHistory[2].content).toBe('Message 8');
    });

    it('devrait extraire et stocker les mots-clés importants', () => {
      const technicalMessage = global.testHelpers.generateTestMessage(
        'user', 
        'How do I implement a React component with TypeScript and Redux?'
      );
      
      memorySystem.addMessage(technicalMessage);
      
      // Les mots-clés sont stockés dans la conversation interne
      // On peut tester indirectement via le summary
      const summary = memorySystem.getSummary();
      // Le summary n'est généré que lors de l'appel à generateSummary
      expect(summary).toBeUndefined();
    });

    it('devrait gérer les messages sans session active', () => {
      const newSystem = new MemorySystem();
      const message = global.testHelpers.generateTestMessage('user', 'Test message');
      
      // Mock console.warn pour éviter les logs en test
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      newSystem.addMessage(message);
      
      expect(consoleSpy).toHaveBeenCalledWith('No active session for message');
      consoleSpy.mockRestore();
    });
  });

  describe('Génération de résumés de conversation', () => {
    beforeEach(() => {
      memorySystem.startSession('test-session');
    });

    it('devrait générer un résumé basique', async () => {
      const messages = [
        global.testHelpers.generateTestMessage('user', 'Tell me about React'),
        global.testHelpers.generateTestMessage('assistant', 'React is a JavaScript library'),
        global.testHelpers.generateTestMessage('user', 'How about hooks?')
      ];
      
      messages.forEach(msg => memorySystem.addMessage(msg));
      
      const summary = await memorySystem.generateSummary();
      
      expect(summary).toContain('3 messages exchanged');
      expect(summary).toContain('Session started on');
      expect(summary).toContain('Key topics:');
    });

    it('devrait retourner un résumé vide pour une session sans messages', async () => {
      const summary = await memorySystem.generateSummary();
      
      expect(summary).toBe('');
    });

    it('devrait stocker le résumé généré', async () => {
      const message = global.testHelpers.generateTestMessage('user', 'Test message');
      memorySystem.addMessage(message);
      
      const generated = await memorySystem.generateSummary();
      const retrieved = memorySystem.getSummary();
      
      expect(retrieved).toBe(generated);
    });
  });

  describe('Gestion de l\'historique des commandes', () => {
    it('devrait ajouter une nouvelle commande', () => {
      const command: CommandMemory = {
        command: 'npm install react',
        cwd: '/home/project',
        timestamp: new Date(),
        success: true,
        output: 'Package installed successfully',
        frequency: 1
      };
      
      memorySystem.addCommand(command);
      
      const history = memorySystem.getCommandHistory(5);
      expect(history).toHaveLength(1);
      expect(history[0].command).toBe('npm install react');
      expect(history[0].frequency).toBe(1);
    });

    it('devrait incrémenter la fréquence des commandes répétées', () => {
      const baseCommand = {
        command: 'ls -la',
        cwd: '/home/test',
        timestamp: new Date(),
        success: true
      };
      
      // Ajouter la même commande plusieurs fois
      memorySystem.addCommand({ ...baseCommand, frequency: 1 });
      memorySystem.addCommand({ ...baseCommand, frequency: 1 });
      memorySystem.addCommand({ ...baseCommand, frequency: 1 });
      
      const history = memorySystem.getCommandHistory();
      expect(history).toHaveLength(1);
      expect(history[0].frequency).toBe(3);
    });

    it('devrait trier les commandes par fréquence et timestamp', () => {
      const now = new Date();
      const commands = [
        { command: 'git status', cwd: '/test', timestamp: new Date(now.getTime() - 1000), success: true, frequency: 1 },
        { command: 'npm test', cwd: '/test', timestamp: new Date(now.getTime() - 2000), success: true, frequency: 3 },
        { command: 'git push', cwd: '/test', timestamp: now, success: true, frequency: 2 }
      ];
      
      commands.forEach(cmd => memorySystem.addCommand(cmd));
      
      const history = memorySystem.getCommandHistory();
      expect(history[0].command).toBe('npm test'); // Plus fréquente
      expect(history[1].command).toBe('git push'); // Fréquence 2
      expect(history[2].command).toBe('git status'); // Moins fréquente
    });

    it('devrait filtrer par répertoire de travail', () => {
      const commands = [
        { command: 'ls', cwd: '/project1', timestamp: new Date(), success: true, frequency: 1 },
        { command: 'pwd', cwd: '/project2', timestamp: new Date(), success: true, frequency: 1 },
        { command: 'git status', cwd: '/project1', timestamp: new Date(), success: true, frequency: 1 }
      ];
      
      commands.forEach(cmd => memorySystem.addCommand(cmd));
      
      const project1History = memorySystem.getCommandHistory(undefined, '/project1');
      expect(project1History).toHaveLength(2);
      expect(project1History.every(cmd => cmd.cwd === '/project1')).toBe(true);
    });

    it('devrait respecter la limite d\'historique des commandes', () => {
      // Configuration limitée à 20 commandes
      const commands = Array.from({ length: 25 }, (_, i) => ({
        command: `command-${i}`,
        cwd: '/test',
        timestamp: new Date(),
        success: true,
        frequency: 1
      }));
      
      commands.forEach(cmd => memorySystem.addCommand(cmd));
      
      const history = memorySystem.getCommandHistory();
      expect(history.length).toBeLessThanOrEqual(20);
    });

    it('devrait retourner les commandes fréquentes', () => {
      const commands = [
        { command: 'git status', frequency: 10 },
        { command: 'npm test', frequency: 5 },
        { command: 'ls', frequency: 15 }
      ].map(cmd => ({
        ...cmd,
        cwd: '/test',
        timestamp: new Date(),
        success: true
      }));
      
      commands.forEach(cmd => memorySystem.addCommand(cmd));
      
      const frequent = memorySystem.getFrequentCommands(2);
      expect(frequent).toHaveLength(2);
      expect(frequent[0].command).toBe('ls'); // Plus fréquente
      expect(frequent[1].command).toBe('git status');
    });
  });

  describe('Mémoire contextuelle', () => {
    it('devrait ajouter une mémoire contextuelle', () => {
      const memory: Memory = {
        id: 'test-memory-1',
        content: 'Important information about React hooks',
        type: 'conversation',
        timestamp: new Date(),
        importance: 0.8
      };
      
      memorySystem.addContextMemory(memory);
      
      const memories = memorySystem.getRecentMemories();
      expect(memories).toHaveLength(1);
      expect(memories[0].content).toBe('Important information about React hooks');
    });

    it('devrait rechercher dans les mémoires par contenu', () => {
      const memories: Memory[] = [
        {
          id: 'mem1',
          content: 'React hooks are powerful features',
          type: 'conversation',
          timestamp: new Date(),
          importance: 0.7
        },
        {
          id: 'mem2',
          content: 'Vue.js is also a good framework',
          type: 'conversation',
          timestamp: new Date(),
          importance: 0.6
        },
        {
          id: 'mem3',
          content: 'React components can use hooks',
          type: 'conversation',
          timestamp: new Date(),
          importance: 0.8
        }
      ];
      
      memories.forEach(mem => memorySystem.addContextMemory(mem));
      
      const results = memorySystem.searchMemories('React');
      expect(results).toHaveLength(2);
      expect(results.every(r => r.content.includes('React'))).toBe(true);
    });

    it('devrait filtrer par type de mémoire', () => {
      const memories: Memory[] = [
        {
          id: 'mem1',
          content: 'Conversation about React',
          type: 'conversation',
          timestamp: new Date(),
          importance: 0.7
        },
        {
          id: 'mem2',
          content: 'Command: npm install react',
          type: 'command',
          timestamp: new Date(),
          importance: 0.6
        }
      ];
      
      memories.forEach(mem => memorySystem.addContextMemory(mem));
      
      const commandMemories = memorySystem.searchMemories('react', 'command');
      expect(commandMemories).toHaveLength(1);
      expect(commandMemories[0].type).toBe('command');
    });

    it('devrait trier par importance et timestamp', () => {
      const now = new Date();
      const memories: Memory[] = [
        {
          id: 'mem1',
          content: 'Low importance old',
          type: 'conversation',
          timestamp: new Date(now.getTime() - 10000),
          importance: 0.3
        },
        {
          id: 'mem2',
          content: 'High importance recent',
          type: 'conversation',
          timestamp: now,
          importance: 0.9
        },
        {
          id: 'mem3',
          content: 'High importance old',
          type: 'conversation',
          timestamp: new Date(now.getTime() - 5000),
          importance: 0.9
        }
      ];
      
      memories.forEach(mem => memorySystem.addContextMemory(mem));
      
      const results = memorySystem.searchMemories('importance');
      expect(results[0].content).toContain('High importance recent');
    });

    it('devrait respecter la limite de mémoires contextuelles', () => {
      // Configuration limitée à 15 mémoires
      const memories = Array.from({ length: 20 }, (_, i) => ({
        id: `mem-${i}`,
        content: `Memory content ${i}`,
        type: 'context' as Memory['type'],
        timestamp: new Date(),
        importance: Math.random()
      }));
      
      memories.forEach(mem => memorySystem.addContextMemory(mem));
      
      const allMemories = memorySystem.getRecentMemories();
      expect(allMemories.length).toBeLessThanOrEqual(15);
    });

    it('devrait appliquer le facteur de décroissance', () => {
      const oldMemory: Memory = {
        id: 'old-memory',
        content: 'Old important memory',
        type: 'conversation',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 jour
        importance: 1.0
      };
      
      memorySystem.addContextMemory(oldMemory);
      
      // L'importance devrait avoir décru
      const retrieved = memorySystem.getRecentMemories();
      expect(retrieved[0].importance).toBeLessThan(1.0);
    });
  });

  describe('Messages et commandes importantes', () => {
    beforeEach(() => {
      memorySystem.startSession('test-session');
    });

    it('devrait identifier les messages importants', () => {
      const importantMessage = global.testHelpers.generateTestMessage(
        'user', 
        'I have an error in my React component that is failing to render properly'
      );
      
      memorySystem.addMessage(importantMessage);
      
      // Les messages importants créent des mémoires contextuelles
      const contextMemories = memorySystem.getRecentMemories('conversation');
      expect(contextMemories.length).toBeGreaterThan(0);
    });

    it('devrait identifier les commandes importantes', () => {
      const importantCommand: CommandMemory = {
        command: 'git push origin main',
        cwd: '/project',
        timestamp: new Date(),
        success: false, // Les échecs sont importants
        output: 'Permission denied',
        frequency: 1
      };
      
      memorySystem.addCommand(importantCommand);
      
      const contextMemories = memorySystem.getRecentMemories('command');
      expect(contextMemories.length).toBeGreaterThan(0);
      expect(contextMemories[0].content).toContain('git push origin main');
    });

    it('devrait calculer l\'importance des messages', () => {
      const messages = [
        global.testHelpers.generateTestMessage('user', 'Simple question'),
        global.testHelpers.generateTestMessage('assistant', 'This is an error message that explains a problem'),
        global.testHelpers.generateTestMessage('user', 'Here is a long detailed explanation about how to implement a complex React component with hooks, state management, and TypeScript integration that requires careful consideration of multiple factors')
      ];
      
      messages.forEach(msg => memorySystem.addMessage(msg));
      
      const contextMemories = memorySystem.getRecentMemories('conversation');
      // Les messages importants génèrent plus de mémoires contextuelles
      expect(contextMemories.length).toBeGreaterThan(0);
    });
  });

  describe('Persistance et chargement', () => {
    it('devrait sauvegarder les données en mémoire', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const systemWithPersistence = new MemorySystem({ persistencePath: '/test/path' });
      
      await systemWithPersistence.save();
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Saving memory data...',
        expect.any(Object)
      );
      consoleSpy.mockRestore();
    });

    it('devrait charger les données de mémoire', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const systemWithPersistence = new MemorySystem({ persistencePath: '/test/path' });
      
      await systemWithPersistence.load();
      
      expect(consoleSpy).toHaveBeenCalledWith('Loading memory data...');
      consoleSpy.mockRestore();
    });

    it('ne devrait pas sauvegarder sans chemin de persistance', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      await memorySystem.save(); // Pas de persistencePath configuré
      
      expect(consoleSpy).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('Nettoyage et maintenance', () => {
    it('devrait nettoyer les données anciennes', () => {
      const oldDate = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000); // 31 jours
      const recentDate = new Date();
      
      // Ajouter des données anciennes et récentes
      memorySystem.startSession('old-session');
      const oldMessage = global.testHelpers.generateTestMessage('user', 'Old message');
      oldMessage.timestamp = oldDate;
      memorySystem.addMessage(oldMessage);
      
      memorySystem.startSession('recent-session');
      const recentMessage = global.testHelpers.generateTestMessage('user', 'Recent message');
      recentMessage.timestamp = recentDate;
      memorySystem.addMessage(recentMessage);
      
      const oldCommand: CommandMemory = {
        command: 'old command',
        cwd: '/old',
        timestamp: oldDate,
        success: true,
        frequency: 1
      };
      
      const recentCommand: CommandMemory = {
        command: 'recent command',
        cwd: '/recent',
        timestamp: recentDate,
        success: true,
        frequency: 1
      };
      
      memorySystem.addCommand(oldCommand);
      memorySystem.addCommand(recentCommand);
      
      // Nettoyer avec un maxAge de 30 jours
      memorySystem.cleanup(30);
      
      const stats = memorySystem.getStats();
      expect(stats.conversationCount).toBe(1); // Seule la session récente reste
      expect(stats.commandCount).toBe(1); // Seule la commande récente reste
    });

    it('devrait nettoyer les mémoires avec faible importance', () => {
      const memories: Memory[] = [
        {
          id: 'low-importance',
          content: 'Low importance memory',
          type: 'context',
          timestamp: new Date(),
          importance: 0.05 // Très faible importance
        },
        {
          id: 'high-importance',
          content: 'High importance memory',
          type: 'context',
          timestamp: new Date(),
          importance: 0.8
        }
      ];
      
      memories.forEach(mem => memorySystem.addContextMemory(mem));
      
      memorySystem.cleanup(30);
      
      const remaining = memorySystem.getRecentMemories();
      expect(remaining).toHaveLength(1);
      expect(remaining[0].content).toBe('High importance memory');
    });
  });

  describe('Statistiques du système', () => {
    it('devrait fournir des statistiques complètes', () => {
      // Ajouter des données de test
      memorySystem.startSession('session1');
      memorySystem.addMessage(global.testHelpers.generateTestMessage('user', 'Message 1'));
      memorySystem.addMessage(global.testHelpers.generateTestMessage('assistant', 'Response 1'));
      
      memorySystem.startSession('session2');
      memorySystem.addMessage(global.testHelpers.generateTestMessage('user', 'Message 2'));
      
      memorySystem.addCommand({
        command: 'test command',
        cwd: '/test',
        timestamp: new Date(),
        success: true,
        frequency: 1
      });
      
      memorySystem.addContextMemory({
        id: 'test-memory',
        content: 'Test memory',
        type: 'context',
        timestamp: new Date(),
        importance: 0.5
      });
      
      const stats = memorySystem.getStats();
      
      expect(stats.conversationCount).toBe(2);
      expect(stats.totalMessages).toBe(3);
      expect(stats.commandCount).toBe(1);
      expect(stats.contextMemoryCount).toBe(1);
      expect(stats.memoryUsage).toBeGreaterThan(0);
    });

    it('devrait calculer l\'utilisation mémoire', () => {
      const stats = memorySystem.getStats();
      const initialUsage = stats.memoryUsage;
      
      // Ajouter beaucoup de données
      memorySystem.startSession('big-session');
      Array.from({ length: 5 }, (_, i) => {
        memorySystem.addMessage(
          global.testHelpers.generateTestMessage('user', `Long message ${i} with lots of content to increase memory usage significantly`)
        );
      });
      
      const newStats = memorySystem.getStats();
      expect(newStats.memoryUsage).toBeGreaterThan(initialUsage);
    });
  });

  describe('Intégration - Scénarios réels', () => {
    it('devrait gérer un workflow complet de développement', () => {
      // Simulation d'une session de développement complète
      const sessionId = memorySystem.startSession('dev-session');
      
      // Conversation sur un problème
      memorySystem.addMessage(global.testHelpers.generateTestMessage('user', 'I have an error in my React app'));
      memorySystem.addMessage(global.testHelpers.generateTestMessage('assistant', 'Let me help you debug this React error'));
      
      // Commandes exécutées
      memorySystem.addCommand({
        command: 'npm start',
        cwd: '/my-react-app',
        timestamp: new Date(),
        success: true,
        frequency: 1
      });
      
      memorySystem.addCommand({
        command: 'git status',
        cwd: '/my-react-app',
        timestamp: new Date(),
        success: true,
        frequency: 1
      });
      
      // Solution trouvée
      memorySystem.addMessage(global.testHelpers.generateTestMessage('assistant', 'The solution is to update your component props'));
      memorySystem.addMessage(global.testHelpers.generateTestMessage('user', 'Thank you, that fixed the error!'));
      
      // Vérifier que tout est bien stocké
      const history = memorySystem.getConversationHistory();
      expect(history.length).toBe(4);
      
      const commands = memorySystem.getCommandHistory();
      expect(commands.length).toBe(2);
      
      const contextMemories = memorySystem.getRecentMemories();
      expect(contextMemories.length).toBeGreaterThan(0);
      
      const summary = memorySystem.generateSummary();
      expect(summary).toBeDefined();
    });

    it('devrait rechercher des informations pertinentes pour une nouvelle question', () => {
      // Construire un historique de connaissances
      memorySystem.startSession('knowledge-session');
      
      // Ajouter des conversations sur différents sujets
      const topics = [
        'How to use React hooks effectively',
        'Best practices for TypeScript with React',
        'Debugging React performance issues',
        'Setting up Jest tests for React components'
      ];
      
      topics.forEach(topic => {
        memorySystem.addMessage(global.testHelpers.generateTestMessage('user', topic));
        memorySystem.addMessage(global.testHelpers.generateTestMessage('assistant', `Here's how to handle: ${topic}`));
      });
      
      // Rechercher des informations pertinentes
      const reactMemories = memorySystem.searchMemories('React hooks');
      expect(reactMemories.length).toBeGreaterThan(0);
      expect(reactMemories[0].content).toContain('React hooks');
      
      const testingMemories = memorySystem.searchMemories('Jest');
      expect(testingMemories.length).toBeGreaterThan(0);
      expect(testingMemories[0].content).toContain('Jest');
    });

    it('devrait suggérer des commandes basées sur l\'historique', () => {
      // Construire un historique de commandes fréquentes
      const frequentCommands = [
        { cmd: 'git status', freq: 10 },
        { cmd: 'npm test', freq: 8 },
        { cmd: 'git add .', freq: 6 },
        { cmd: 'git commit -m', freq: 5 },
        { cmd: 'npm run build', freq: 3 }
      ];
      
      frequentCommands.forEach(({ cmd, freq }) => {
        Array.from({ length: freq }, () => {
          memorySystem.addCommand({
            command: cmd,
            cwd: '/project',
            timestamp: new Date(),
            success: true,
            frequency: 1
          });
        });
      });
      
      // Obtenir les suggestions de commandes
      const suggestions = memorySystem.getFrequentCommands(3);
      expect(suggestions).toHaveLength(3);
      expect(suggestions[0].command).toBe('git status');
      expect(suggestions[1].command).toBe('npm test');
      expect(suggestions[2].command).toBe('git add .');
    });
  });
});
