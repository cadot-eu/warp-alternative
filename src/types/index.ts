// Types pour l'application Warp Clone

export interface DeepSeekConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens: number;
}

export interface Agent {
  id: string;
  name: string;
  status: 'idle' | 'working' | 'paused' | 'error';
  task: string | null;
  progress: number;
  createdAt: Date;
  lastActivity: Date;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  agentId?: string;
  metadata?: Record<string, any>;
}

export interface TerminalSession {
  id: string;
  pid: number;
  cwd: string;
  shell: string;
  isActive: boolean;
}

export interface MCPServer {
  id: string;
  name: string;
  url: string;
  status: 'connected' | 'disconnected' | 'error';
  capabilities: string[];
}

export interface RAGDocument {
  id: string;
  content: string;
  metadata: {
    source: string;
    type: 'file' | 'web' | 'repository';
    timestamp: Date;
    tags?: string[];
  };
  vector?: number[];
}

export interface Memory {
  id: string;
  content: string;
  type: 'conversation' | 'command' | 'context';
  timestamp: Date;
  importance: number;
  agentId?: string;
}

export interface CodebaseContext {
  repository: string;
  language: string;
  files: CodeFile[];
  structure: DirectoryNode;
  dependencies: Dependency[];
}

export interface CodeFile {
  path: string;
  content: string;
  language: string;
  lastModified: Date;
  size: number;
}

export interface DirectoryNode {
  name: string;
  type: 'file' | 'directory';
  children?: DirectoryNode[];
  path: string;
}

export interface Dependency {
  name: string;
  version: string;
  type: 'production' | 'development';
}

export interface LinearIssue {
  id: string;
  title: string;
  description: string;
  status: string;
  assignee?: string;
  priority: number;
  labels: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SearchResult {
  id: string;
  title: string;
  content: string;
  url: string;
  source: 'web' | 'codebase' | 'memory';
  relevance: number;
}
