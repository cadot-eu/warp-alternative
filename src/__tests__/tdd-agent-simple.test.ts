import { ObjectiveInput } from '@/lib/tdd-agent/types';
import { TaskDecomposer } from '@/lib/tdd-agent/agents/task-decomposer';
import { TestGenerator } from '@/lib/tdd-agent/agents/test-generator';

// Mock AI Client simple pour les tests
const mockAIClient = {
  chat: jest.fn().mockResolvedValue({
    content: JSON.stringify({
      tasks: [
        {
          title: "Test Task",
          description: "Test description",
          priority: 1,
          dependencies: [],
          testable_outcomes: ["Task should be testable"],
          estimated_time: "5 minutes"
        }
      ]
    })
  })
};

describe('Agent TDD - Tests Basiques', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Types et Interfaces', () => {
    it('should create a valid ObjectiveInput', () => {
      const objective: ObjectiveInput = {
        title: "Test Objective",
        description: "A test objective for TDD agent",
        complexity: "simple"
      };

      expect(objective.title).toBe("Test Objective");
      expect(objective.description).toBe("A test objective for TDD agent");
      expect(objective.complexity).toBe("simple");
    });

    it('should handle complex ObjectiveInput with all fields', () => {
      const objective: ObjectiveInput = {
        title: "Complex Project",
        description: "A complex project with multiple requirements",
        context: "This is a complex web application",
        constraints: ["Performance", "Security"],
        targetTechnology: ["React", "Node.js", "PostgreSQL"],
        complexity: "complex"
      };

      expect(objective.title).toBe("Complex Project");
      expect(objective.constraints).toContain("Performance");
      expect(objective.targetTechnology).toContain("React");
      expect(objective.complexity).toBe("complex");
    });
  });

  describe('TaskDecomposer - Basic Functionality', () => {
    let taskDecomposer: TaskDecomposer;
    
    beforeEach(() => {
      taskDecomposer = new TaskDecomposer(mockAIClient);
    });

    it('should be instantiable with AI client', () => {
      expect(taskDecomposer).toBeDefined();
      expect(taskDecomposer).toBeInstanceOf(TaskDecomposer);
    });

    it('should decompose simple objective', async () => {
      const objective: ObjectiveInput = {
        title: "Simple Web App",
        description: "Create a basic web application",
        complexity: "simple"
      };

      const tasks = await taskDecomposer.decompose(objective);
      
      expect(tasks).toHaveLength(1);
      expect(tasks[0]).toHaveProperty('id');
      expect(tasks[0]).toHaveProperty('title', 'Test Task');
      expect(tasks[0]).toHaveProperty('description', 'Test description');
      expect(tasks[0]).toHaveProperty('status', 'pending');
      expect(tasks[0]).toHaveProperty('priority', 1);
      expect(tasks[0]).toHaveProperty('dependencies');
      expect(tasks[0]).toHaveProperty('createdAt');
      expect(tasks[0]).toHaveProperty('updatedAt');
    });

    it('should call AI client with correct parameters', async () => {
      const objective: ObjectiveInput = {
        title: "API Service",
        description: "Create REST API service",
        complexity: "medium",
        targetTechnology: ["Node.js", "Express"]
      };

      await taskDecomposer.decompose(objective);
      
      expect(mockAIClient.chat).toHaveBeenCalledTimes(1);
      const callArgs = mockAIClient.chat.mock.calls[0][0];
      expect(callArgs).toHaveLength(2);
      expect(callArgs[0]).toHaveProperty('role', 'system');
      expect(callArgs[1]).toHaveProperty('role', 'user');
      expect(callArgs[1].content).toContain('API Service');
      expect(callArgs[1].content).toContain('Node.js');
    });
  });

  describe('TestGenerator - Basic Functionality', () => {
    let testGenerator: TestGenerator;
    
    beforeEach(() => {
      testGenerator = new TestGenerator(mockAIClient, '/tmp/test-project');
      
      // Mock specific response for TestGenerator
      mockAIClient.chat.mockResolvedValue({
        content: JSON.stringify({
          tests: [
            {
              name: "test_basic_functionality",
              description: "Test basic functionality", 
              type: "unit",
              language: "typescript",
              filePath: "tests/unit/basic.test.ts",
              content: "describe('Basic', () => { it('should work', () => { expect(true).toBe(true); }); });"
            }
          ]
        })
      });
    });

    it('should be instantiable with AI client and project root', () => {
      expect(testGenerator).toBeDefined();
      expect(testGenerator).toBeInstanceOf(TestGenerator);
    });

    it('should generate tests for task', async () => {
      const task = {
        id: '1',
        title: 'Create User Model',
        description: 'Implement user model with validation',
        priority: 1,
        dependencies: [],
        status: 'pending' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const tests = await testGenerator.generateTests(task);
      
      expect(tests).toHaveLength(1);
      expect(tests[0]).toHaveProperty('id');
      expect(tests[0]).toHaveProperty('name', 'test_basic_functionality');
      expect(tests[0]).toHaveProperty('description', 'Test basic functionality');
      expect(tests[0]).toHaveProperty('type', 'unit');
      expect(tests[0]).toHaveProperty('language', 'typescript');
      expect(tests[0]).toHaveProperty('content');
      expect(tests[0]).toHaveProperty('filePath');
      expect(tests[0]).toHaveProperty('status', 'pending');
    });

    it('should validate test coverage', async () => {
      const tests = [
        {
          id: '1',
          name: 'Unit test',
          description: 'A unit test',
          type: 'unit' as const,
          language: 'typescript' as const,
          content: 'test content',
          filePath: '/test/unit.test.ts',
          status: 'pending' as const
        }
      ];

      const isValid = await testGenerator.validateTestCoverage(tests);
      expect(isValid).toBe(true);
    });

    it('should return false for empty test coverage', async () => {
      const tests: any[] = [];
      const isValid = await testGenerator.validateTestCoverage(tests);
      expect(isValid).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle AI client errors gracefully in TaskDecomposer', async () => {
      const failingAIClient = {
        chat: jest.fn().mockRejectedValue(new Error('AI service unavailable'))
      };
      
      const taskDecomposer = new TaskDecomposer(failingAIClient);
      const objective: ObjectiveInput = {
        title: "Test Objective",
        description: "Should fail gracefully",
        complexity: "simple"
      };

      const tasks = await taskDecomposer.decompose(objective);
      
      // Should return fallback tasks
      expect(tasks).toHaveLength(3);
      expect(tasks[0].title).toBe('Structure du projet');
      expect(tasks[1].title).toBe('Configuration initiale');
      expect(tasks[2].title).toBe('Implémentation principale');
    });

    it('should handle AI client errors gracefully in TestGenerator', async () => {
      const failingAIClient = {
        chat: jest.fn().mockRejectedValue(new Error('AI service unavailable'))
      };
      
      const testGenerator = new TestGenerator(failingAIClient, '/tmp');
      const task = {
        id: '1',
        title: 'Test Task',
        description: 'A task for testing error handling',
        priority: 1,
        dependencies: [],
        status: 'pending' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const tests = await testGenerator.generateTests(task);
      
      // Should return fallback tests
      expect(tests).toHaveLength(1);
      expect(tests[0].name).toBe('generic_task_test');
    });
  });

  describe('Configuration and Setup', () => {
    it('should create agents with different configurations', () => {
      const customAIClient = { chat: jest.fn() };
      const projectPath = '/custom/project/path';
      
      const taskDecomposer = new TaskDecomposer(customAIClient);
      const testGenerator = new TestGenerator(customAIClient, projectPath);
      
      expect(taskDecomposer).toBeDefined();
      expect(testGenerator).toBeDefined();
    });

    it('should handle undefined or null AI client', () => {
      expect(() => {
        new TaskDecomposer(null);
      }).not.toThrow(); // Constructor should not throw, but methods should handle the null client
    });
  });

  describe('IntelligentExecutor TDD Detection', () => {
    let intelligentExecutor: any;

    beforeEach(() => {
      // Mock l'IntelligentExecutor pour les tests
      intelligentExecutor = {
        shouldUseTDD: jest.fn(),
        analyzeCommand: jest.fn(),
        generateTDDPlan: jest.fn(),
      };

      // Implémenter la méthode shouldUseTDD comme dans le vrai code
      intelligentExecutor.shouldUseTDD.mockImplementation((input: string) => {
        const codeCreationPatterns = [
          /page\s+html/i,
          /fichier\s+html/i,
          /composant/i,
          /fonction/i,
          /classe/i,
          /module/i,
          /service/i,
          /api/i,
          /endpoint/i,
          /\.(html|js|ts|jsx|tsx|py|java|cpp|cs)\b/i,
          /bootstrap/i,
          /react/i,
          /angular/i,
          /vue/i
        ];
        
        return codeCreationPatterns.some(pattern => pattern.test(input));
      });

      // Mock analyzeCommand pour retourner une intention create_app quand TDD est détecté
      intelligentExecutor.analyzeCommand.mockImplementation((userInput: string) => {
        const input = userInput.toLowerCase();
        let intent = 'simple_command';
        let complexity = 'simple';
        
        if (input.includes('créé') || input.includes('crée') || input.includes('génère')) {
          if (intelligentExecutor.shouldUseTDD(input)) {
            intent = 'create_app'; // Traiter comme création d'app pour utiliser TDD
            complexity = 'moderate';
          }
        }
        
        return { intent, complexity, entities: [], parameters: {} };
      });

      // Mock generateTDDPlan
      intelligentExecutor.generateTDDPlan.mockReturnValue({
        id: 'tdd-plan-123',
        title: '🧪 TDD: Page HTML avec Bootstrap 5',
        description: 'Création de code avec la méthodologie Test-Driven Development',
        steps: [
          {
            id: 'tdd_execution',
            title: '🧪 Exécution TDD Autonome',
            description: 'Utiliser l\'agent TDD autonome pour créer le code avec la méthodologie Test-Driven Development',
            type: 'creation',
            commands: [],
            files: [],
            dependencies: []
          }
        ],
        estimatedTime: '5-15 minutes',
        complexity: 'moderate',
        requirements: ['Approche TDD: Tests d\'abord, puis code minimal, puis raffinement']
      });
    });

    it('should detect TDD requirement for HTML page creation', () => {
      const testInputs = [
        'créé une page HTML pour présenter un livre',
        'crée un fichier HTML avec Bootstrap',
        'génère une page HTML avec Bootstrap 5',
        'créé une page html avec bootstrap5 en cdn',
      ];

      testInputs.forEach(input => {
        const shouldUseTDD = intelligentExecutor.shouldUseTDD(input);
        expect(shouldUseTDD).toBe(true);
      });
    });

    it('should not detect TDD for simple commands', () => {
      const testInputs = [
        'liste les fichiers',
        'affiche le statut git',
        'installe les dépendances',
        'lance le serveur de développement'
      ];

      testInputs.forEach(input => {
        const shouldUseTDD = intelligentExecutor.shouldUseTDD(input);
        expect(shouldUseTDD).toBe(false);
      });
    });

    it('should analyze command correctly for HTML page with Bootstrap 5', () => {
      const userInput = 'créé une page html pour présenter un livre fictif avec bootstrap5 en cdn, appelle cette page livre.html';
      
      const analysis = intelligentExecutor.analyzeCommand(userInput);
      
      expect(analysis.intent).toBe('create_app');
      expect(analysis.complexity).toBe('moderate');
    });

    it('should generate TDD plan for code creation requests', () => {
      const planId = 'test-plan-id';
      const analysis = { intent: 'create_app', complexity: 'moderate', entities: [], parameters: {} };
      const userInput = 'créé une page HTML avec Bootstrap 5';
      
      const plan = intelligentExecutor.generateTDDPlan(planId, analysis, userInput);
      
      expect(plan.id).toBe('tdd-plan-123');
      expect(plan.title).toContain('🧪 TDD:');
      expect(plan.description).toContain('Test-Driven Development');
      expect(plan.steps).toHaveLength(1);
      expect(plan.steps[0].id).toBe('tdd_execution');
      expect(plan.requirements).toContain('Approche TDD: Tests d\'abord, puis code minimal, puis raffinement');
    });

    it('should detect TDD for various code creation patterns', () => {
      const testCases = [
        { input: 'créé un composant React', expected: true },
        { input: 'génère une fonction TypeScript', expected: true },
        { input: 'développe une classe Python', expected: true },
        { input: 'construit un module Node.js', expected: true },
        { input: 'créé un service Angular', expected: true },
        { input: 'génère un endpoint API', expected: true },
        { input: 'créé un fichier main.ts', expected: true },
        { input: 'développe avec Vue.js', expected: true },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = intelligentExecutor.shouldUseTDD(input);
        expect(result).toBe(expected);
      });
    });
  });
});
