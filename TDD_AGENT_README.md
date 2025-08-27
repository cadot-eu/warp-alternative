# 🤖 Agent TDD Autonome

Un agent auto-génératif avec boucle TDD qui décompose automatiquement vos objectifs en sous-tâches, génère les tests, implémente le code et raffine jusqu'à ce que tous les tests passent.

## 🌟 Caractéristiques

### Architecture TDD Autonome
```
Agent IA
├── Task Decomposer (décompose objectif en sous-tâches)
├── Test Generator (créé tests avant code)
├── Code Generator (implémente pour passer tests)
├── Test Runner (exécute et analyse résultats)
├── Code Refiner (modifie selon échecs)
└── Progress Tracker (passe à l'étape suivante)
```

### Cycle de Vie Autonome
1. **Décomposition** : Analyse l'objectif et crée des tâches testables
2. **Génération de Tests** : Crée des tests TDD avant toute implémentation
3. **Génération de Code** : Implémente le code minimal pour passer les tests
4. **Exécution de Tests** : Lance les tests et analyse les résultats
5. **Raffinement** : Corrige le code si des tests échouent
6. **Progression** : Passe à la tâche suivante ou termine

## 🚀 Installation et Usage

### Prérequis
```bash
npm install uuid @types/uuid
npm install @radix-ui/react-slot @radix-ui/react-label @radix-ui/react-progress
npm install class-variance-authority clsx tailwind-merge
```

### Usage de base
```typescript
import { AutonomousTDDAgent } from '@/lib/tdd-agent/autonomous-tdd-agent';
import { ObjectiveInput } from '@/lib/tdd-agent/types';

// Configuration de l'objectif
const objective: ObjectiveInput = {
  title: "Site web Docker avec DB",
  description: "Créer une application web Node.js avec API REST et PostgreSQL",
  context: "Application avec Express.js, TypeORM, et tests complets",
  constraints: ["Coverage > 80%", "Docker image < 500MB"],
  targetTechnology: ["Node.js", "TypeScript", "Docker", "PostgreSQL"],
  complexity: "complex"
};

// Créer et lancer l'agent
const agent = new AutonomousTDDAgent(
  aiClient, // Votre client IA (DeepSeek, etc.)
  './mon-projet',
  (state) => console.log(`Progression: ${state.iterationCount} itérations`)
);

const result = await agent.executeObjective(objective);
console.log(`Terminé ! ${result.passedTests}/${result.totalTests} tests réussis`);
```

### Interface React
```tsx
import TDDAgentInterface from '@/components/tdd-agent/TDDAgentInterface';

export default function MyPage() {
  return (
    <TDDAgentInterface 
      aiClient={myAIClient}
      projectRoot="./my-project"
    />
  );
}
```

## 📊 Exemple Complet : Site Web Docker

### Objectif
```typescript
const dockerWebAppObjective = {
  title: "Site web Docker avec DB",
  description: `
    1. Serveur Express.js avec API REST
    2. Base de données PostgreSQL
    3. Container Docker pour l'application
    4. Docker Compose pour orchestrer app + DB
    5. Tests d'intégration complets
  `,
  targetTechnology: ["Node.js", "Express.js", "PostgreSQL", "Docker"],
  complexity: "complex"
};
```

### Étapes Automatiques Générées
1. **Structure projet**
   - Test: `verify_project_structure.sh`
   - Code: Création des dossiers src/, tests/, etc.
   - Validation: Structure conforme ✅

2. **Configuration Docker**
   - Test: `docker_build_test.sh`
   - Code: Dockerfile optimisé Node.js
   - Validation: Image < 500MB ✅

3. **Setup Base de données**
   - Test: `database_connection_test.js`
   - Code: Configuration TypeORM + PostgreSQL
   - Validation: Connexion DB ✅

4. **API REST Users**
   - Test: `users_api_integration.test.ts`
   - Code: Routes CRUD /api/users
   - Validation: Tous endpoints fonctionnels ✅

5. **Docker Compose**
   - Test: `docker_compose_test.sh`
   - Code: Orchestration app + DB
   - Validation: Stack complète démarre ✅

### Résultat Final
```
example-docker-app/
├── src/
│   ├── app.ts              # Express app
│   ├── entities/User.ts    # TypeORM entity
│   ├── routes/users.ts     # API routes
│   └── services/UserService.ts
├── tests/
│   ├── integration/        # Tests API
│   ├── unit/              # Tests services
│   └── scripts/           # Scripts validation
├── docker-compose.yml      # Orchestration
├── Dockerfile             # Image app
└── package.json
```

## 🧪 Types de Tests Supportés

### Tests de Scripts (Bash/Python)
```bash
#!/bin/bash
# Validation structure projet
if [ ! -d "src" ]; then
  echo "FAIL: Dossier src manquant"
  exit 1
fi
echo "PASS: Structure OK"
```

### Tests Unitaires (Jest/TypeScript)
```typescript
describe('UserService', () => {
  it('should create user successfully', async () => {
    const user = await userService.create({ name: 'John' });
    expect(user.id).toBeDefined();
  });
});
```

### Tests d'Intégration (API)
```typescript
describe('API Users', () => {
  it('POST /api/users should create user', async () => {
    const response = await request(app)
      .post('/api/users')
      .send({ name: 'Alice' });
    expect(response.status).toBe(201);
  });
});
```

### Tests E2E (Playwright)
```typescript
test('user workflow', async ({ page }) => {
  await page.goto('/users');
  await page.click('[data-testid="add-user"]');
  await page.fill('#name', 'Bob');
  await page.click('#submit');
  await expect(page.locator('.user-list')).toContainText('Bob');
});
```

## 🎛️ Configuration Avancée

### Personnaliser les Agents
```typescript
const agent = new AutonomousTDDAgent(aiClient, projectRoot);

// Accéder aux agents individuels
const taskDecomposer = agent.taskDecomposer;
const testGenerator = agent.testGenerator;
const codeGenerator = agent.codeGenerator;
```

### Monitoring en Temps Réel
```typescript
const agent = new AutonomousTDDAgent(
  aiClient, 
  projectRoot,
  (state) => {
    console.log(`🔄 Itération ${state.iterationCount}`);
    console.log(`📋 Tâche: ${state.currentTask?.title}`);
    console.log(`🧪 Tests: ${state.passedTests}✅ / ${state.failedTests}❌`);
    
    // Intégration avec UI en temps réel
    updateProgressBar(state);
    displayCurrentTask(state.currentTask);
    showTestResults(state);
  }
);
```

### Limites et Timeouts
```typescript
const progressTracker = new ProgressTracker(
  50,    // Max 50 itérations
  3      // Max 3 retries par tâche
);
```

## 🔍 Debugging et Logs

### Logs Détaillés
L'agent génère des logs détaillés pour chaque étape :
```
🚀 Démarrage de l'agent TDD autonome pour: Site web Docker avec DB
🔄 Décomposition de l'objectif...
✅ 5 tâches créées

🔄 Itération 1
🎯 Prochaine action: generate_tests
🧪 Génération des tests pour: Structure du projet
✅ 2 test(s) généré(s)

🔄 Itération 2
🎯 Prochaine action: generate_code
💻 Génération du code pour: Structure du projet
✅ Code généré: scripts/setup-structure.sh
```

### Rapport Final
Chaque exécution génère un rapport complet :
```markdown
# 🤖 Rapport Agent TDD Autonome

## 📊 Statistiques Globales
- Tâches totales: 5
- Tâches complétées: 5 ✅
- Taux de succès: 100.0%
- Itérations: 23
- Temps d'exécution: 2m 34s

## 🧪 Tests
- Tests totaux: 15
- Tests réussis: 15 ✅
- Tests échoués: 0 ❌

## 💡 Recommandations
- 🎉 Excellent travail ! Tous les tests passent.
```

## 📈 Métriques et Performance

### Métriques Trackées
- Nombre d'itérations
- Taux de réussite des tests
- Temps d'exécution par tâche
- Couverture de code
- Nombre de raffinements

### Optimisations
- Cache des résultats de tests
- Parallélisation des tâches indépendantes
- Réutilisation de code généré
- Stratégies de raffinement adaptatives

## 🛠️ Extensibilité

### Ajouter des Types de Tests
```typescript
// Dans TestRunner
private async runCustomTest(test: Test): Promise<TestResult> {
  switch (test.type) {
    case 'performance':
      return await this.runPerformanceTest(test);
    case 'security':
      return await this.runSecurityTest(test);
    // ...
  }
}
```

### Nouveaux Agents
```typescript
export class SecurityAgent implements ISecurityAgent {
  async scanVulnerabilities(code: GeneratedCode): Promise<SecurityResult[]> {
    // Implémentation scan sécurité
  }
}
```

## 🎯 Cas d'Usage

### Prototypage Rapide
Parfait pour créer rapidement des POCs avec tests intégrés.

### Architecture Microservices
Génération de services individuels avec tests complets.

### Migration Legacy
Réécriture progressive avec couverture de tests automatique.

### Formation TDD
Apprentissage des bonnes pratiques TDD par l'exemple.

## 🤝 Intégration CI/CD

### GitHub Actions
```yaml
name: TDD Agent
on: [push]
jobs:
  generate-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run TDD Agent
        run: |
          npm run tdd-agent
          npm test
```

### Docker
```dockerfile
FROM node:18-alpine
COPY . .
RUN npm install
RUN npm run tdd-agent
CMD ["npm", "test"]
```

---

**Warp Clone - Agent TDD Autonome** 🚀
*Développement révolutionnaire avec IA générative et TDD*
