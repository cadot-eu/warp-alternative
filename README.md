# Warp Clone - Agentic Development Environment

Un clone moderne de [Warp](https://www.warp.dev/) avec intelligence artificielle intégrée, terminal web, et gestion multi-agents.

## 🚀 Fonctionnalités

### ✅ Implémentées
- **Terminal intégré** avec xterm.js et node-pty
- **API DeepSeek** pour l'intelligence artificielle
- **Système MCP** (Model Context Protocol) pour les agents
- **Intégration Linear** via MCP pour la gestion de tâches
- **Recherche web** avec support Tavily/SerpAPI/DuckDuckGo
- **Système RAG** avec vectorisation et recherche sémantique
- **Système de mémoire** pour conversations et commandes
- **Analyseur de codebase** pour contextualisation automatique
- **Interface utilisateur moderne** avec navigation par onglets

### 🔄 En cours
- Interface chat IA interactive
- Panneau de gestion des agents
- Système multi-agents avec coordination
- Tests d'intégration

## 🏗️ Architecture

```
warp-clone/
├── src/
│   ├── components/          # Composants React
│   │   ├── terminal/       # Terminal intégré
│   │   ├── chat/          # Interface chat IA
│   │   ├── agents/        # Gestion des agents
│   │   └── ui/            # Composants UI réutilisables
│   ├── lib/               # Bibliothèques principales
│   │   ├── api/          # Clients API (DeepSeek, etc.)
│   │   ├── mcp/          # Système MCP
│   │   ├── rag/          # Système RAG
│   │   ├── memory/       # Système de mémoire
│   │   ├── search/       # Recherche web
│   │   └── codebase/     # Analyseur de code
│   ├── hooks/            # Hooks React personnalisés
│   ├── stores/           # État global (Zustand)
│   ├── types/            # Types TypeScript
│   └── utils/            # Utilitaires
├── server/               # Serveurs backend
│   ├── terminal-server.js # Serveur WebSocket pour terminal
│   └── package.json      # Dépendances serveur
└── public/               # Assets statiques
```

## 🛠️ Installation

### Prérequis
- Node.js 18+
- npm ou yarn
- Terminal Unix/Linux (pour node-pty)

### Frontend
```bash
cd /home/warp9/warp-clone
npm install
npm run dev
```

### Serveur Terminal
```bash
cd /home/warp9/warp-clone/server
npm install
npm start
```

## ⚙️ Configuration

### Variables d'environnement
Créez un fichier `.env.local` :

```env
# DeepSeek API
DEEPSEEK_API_KEY=your_deepseek_api_key

# Recherche web
TAVILY_API_KEY=your_tavily_api_key
SERP_API_KEY=your_serpapi_key

# Linear
LINEAR_API_KEY=your_linear_api_key
LINEAR_TEAM_ID=your_team_id

# OpenAI (pour embeddings RAG)
OPENAI_API_KEY=your_openai_api_key

# Pinecone (optionnel)
PINCONE_API_KEY=your_pinecone_key
PINCONE_ENVIRONMENT=your_env
PINCONE_INDEX=your_index
```

## 🧠 Systèmes IA

### DeepSeek Integration
- Chat conversationnel avec streaming
- Génération de code contextuelle
- Explication de code
- Suggestions de commandes terminal
- Analyse d'erreurs

### Système RAG
- Vectorisation automatique des documents
- Recherche sémantique
- Génération augmentée par récupération
- Support multi-sources (fichiers, web, repositories)

### Recherche Web
- Support Tavily, SerpAPI, DuckDuckGo
- Recherche de code et documentation
- Filtrages par domaines et types
- Recherche d'actualités

## 🔗 Intégrations

### Linear MCP
- Création/lecture/mise à jour d'issues
- Recherche d'issues
- Gestion de projets et équipes
- Synchronisation bidirectionnelle

### Terminal
- Émulation complète avec node-pty
- Support couleurs et contrôles
- Historique des commandes
- Redimensionnement automatique

## 🏃‍♂️ Utilisation

1. **Démarrer l'application** : `npm run dev`
2. **Démarrer le serveur terminal** : `cd server && npm start`
3. **Ouvrir le navigateur** : `http://localhost:3000`

### Interface
- **Terminal** : Terminal web interactif
- **Chat IA** : Conversation avec DeepSeek (en développement)
- **Agents** : Gestion multi-agents (en développement)

### Système de mémoire
- Persistance automatique des conversations
- Historique des commandes avec fréquence
- Mémoire contextuelle avec importance
- Décroissance temporelle

## 🔧 APIs et Services

### DeepSeek Client
```typescript
import { createDeepSeekClient } from '@/lib/api/deepseek';

const client = createDeepSeekClient(apiKey);
const response = await client.chat(messages);
```

### Système RAG
```typescript
import { createRAGSystem } from '@/lib/rag/rag-system';

const rag = createRAGSystem({ openaiApiKey });
await rag.addDocument({ content, metadata });
const result = await rag.retrieveAndGenerate(query);
```

### Recherche Web
```typescript
import { createWebSearchService } from '@/lib/search/web-search';

const search = createWebSearchService({ provider: 'tavily' });
const results = await search.search(query);
```

## 🚀 Démarrage

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 📝 Licence

MIT License - voir le fichier [LICENSE](LICENSE) pour plus de détails.

## 🙏 Remerciements

- [Warp](https://www.warp.dev/) pour l'inspiration
- [xterm.js](https://xtermjs.org/) pour le terminal web
- [DeepSeek](https://www.deepseek.com/) pour l'API IA
- [Linear](https://linear.app/) pour l'intégration de gestion de tâches

---

**Warp Clone** - Développement agentique révolutionnaire 🚀
# warp-clone
# warp-clone
# warp-clone
# warp-alternative
