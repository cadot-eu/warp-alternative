'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  User, 
  Loader, 
  Brain,
  Terminal,
  MessageSquare,
  Globe,
  FileSearch,
  Plus,
  Settings,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Edit3,
  ToggleLeft,
  ToggleRight,
  Zap,
  X,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DeepSeekService } from '@/services/deepseek';

interface Message {
  id: string;
  type: 'user' | 'agent' | 'system' | 'confirmation';
  content: string;
  timestamp: Date;
  requestType?: 'complex' | 'bash' | 'general';
  pendingCommand?: string;
}

interface AIResponse {
  content: string;
  command?: string;
}

interface EnhancedChatProps {
  onAgentRequest: (request: string) => void;
  workingDir: string;
  className?: string;
  deepseekConnected?: boolean;
}

const DEFAULT_DANGEROUS_COMMANDS = [
  'rm', 'rmdir', 'delete', 'del', 'format', 'fdisk', 
  'mkfs', 'dd', 'shred', 'sudo rm', 'chmod 777',
  'chown', 'killall', 'kill -9', 'halt', 'shutdown',
  'reboot', 'init 0', 'init 6', '> /dev/sda', 'mv * /dev/null'
];

const DEFAULT_PROMPTS = {
  bash: `Tu es un expert en ligne de commande bash. L'utilisateur me demande: "{query}". 
Donne-moi uniquement la commande bash exacte pour accomplir cela, sans explication supplémentaire. 
Répondre uniquement avec la commande, pas de markdown ou de formatage.`,
  
  complex: `Tu es un développeur expert. L'utilisateur demande: "{query}".
Créé un plan TDD complet en suivant ces étapes:
1. Analyser les besoins et définir l'environnement nécessaire
2. Créer les tests qui correspondent aux attentes
3. Implémenter le code pour passer les tests
4. Exécuter les tests et corriger si nécessaire
5. Itérer jusqu'à ce que tous les tests passent
Réponds avec un plan structuré et les commandes nécessaires.`,

  general: `Tu es un assistant IA polyvalent. L'utilisateur te demande: "{query}".
Fournis une réponse complète, claire et utile en français.`
};

export const EnhancedChat: React.FC<EnhancedChatProps> = ({ 
  onAgentRequest,
  workingDir,
  className = '',
  deepseekConnected = false
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentRequestType, setCurrentRequestType] = useState<'complex' | 'bash' | 'general' | null>(null);
  const [dangerousCommands, setDangerousCommands] = useState<string[]>(DEFAULT_DANGEROUS_COMMANDS);
  const [prompts, setPrompts] = useState(DEFAULT_PROMPTS);
  const [showSettings, setShowSettings] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<'bash' | 'complex' | 'general' | null>(null);
  const [tempPrompt, setTempPrompt] = useState('');
  const [pendingConfirmation, setPendingConfirmation] = useState<string | null>(null);
  const [showWebMCP, setShowWebMCP] = useState(false);
  const [showFilesMCP, setShowFilesMCP] = useState(false);
  const [contextEnabled, setContextEnabled] = useState(true);
  const [streamEnabled, setStreamEnabled] = useState(false);
  const [persistentMode, setPersistentMode] = useState<'complex' | 'bash' | 'general' | null>(null);
  
  // Navigation dans l'historique
  const [inputHistory, setInputHistory] = useState<string[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1);
  const [draftMessage, setDraftMessage] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Message d'accueil conditionnel
  useEffect(() => {
    const welcomeMessage = {
      id: '1',
      type: 'system' as const,
      content: deepseekConnected 
        ? '🚀 **Assistant IA prêt !**\n\n✅ DeepSeek API connectée et fonctionnelle\n\nTapez votre demande et choisissez le type :\n• 💻 **Bash** : Commandes shell intelligentes\n• 🧠 **Complexe** : Développement TDD avec IA\n• 💬 **Chat** : Discussion avec l\'IA'
        : '❌ **Assistant IA indisponible**\n\n⚠️ **API DeepSeek déconnectée**\n\nL&apos;application ne peut pas fonctionner sans connexion à DeepSeek.\n\nVérifiez votre clé API et votre connexion internet.',
      timestamp: new Date(),
    };
    
    setMessages([welcomeMessage]);
  }, [deepseekConnected]);

  let messageCounter = useRef(0);
  
  const addMessage = (type: Message['type'], content: string, requestType?: Message['requestType'], pendingCommand?: string) => {
    messageCounter.current++;
    const newMessage: Message = {
      id: `${Date.now()}-${messageCounter.current}`,
      type,
      content,
      timestamp: new Date(),
      requestType,
      pendingCommand,
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const isDangerousCommand = (command: string): boolean => {
    return dangerousCommands.some(dangerous => 
      command.toLowerCase().includes(dangerous.toLowerCase())
    );
  };

  const callAI = async (prompt: string, requestType: 'complex' | 'bash' | 'general'): Promise<AIResponse> => {
    try {
      let finalPrompt = prompt;
      if (contextEnabled) {
        finalPrompt = `Context: Répertoire de travail: ${workingDir}. ${prompt}`;
      }
      
      if (streamEnabled) {
        return await DeepSeekService.callAPIStream(finalPrompt, (chunk) => {
          // Mise à jour en temps réel du message
          setMessages(prev => {
            const lastMessage = prev[prev.length - 1];
            if (lastMessage && lastMessage.type === 'agent') {
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...lastMessage,
                content: lastMessage.content + chunk
              };
              return updated;
            }
            return prev;
          });
        });
      } else {
        const response = await DeepSeekService.callAPI(finalPrompt);
        
        if (requestType === 'bash') {
          // Pour les commandes bash, essayer d'extraire la commande
          const command = DeepSeekService.extractBashCommand(response);
          return {
            content: response,
            command: command || undefined
          };
        } else if (requestType === 'complex') {
          // Pour les tâches complexes, le contenu est le plan TDD
          return {
            content: response,
            // Pour les tâches complexes, on peut extraire des commandes du plan
            command: DeepSeekService.extractBashCommand(response) || undefined
          };
        } else {
          // Pour le chat général, juste retourner le contenu
          return {
            content: response
          };
        }
      }
    } catch (error) {
      console.error('Erreur lors de l\'appel à DeepSeek:', error);
      return {
        content: `❌ Erreur lors de la communication avec l'IA: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
      };
    }
  };

  const handleSendMessage = async (requestType: 'complex' | 'bash' | 'general') => {
    if (!inputValue.trim()) return;

    const userMessage = inputValue.trim();
    
    // Ajouter à l'historique
    setInputHistory(prev => [userMessage, ...prev.filter(msg => msg !== userMessage)].slice(0, 50)); // Garder les 50 derniers
    setCurrentHistoryIndex(-1);
    setDraftMessage('');
    
    setInputValue('');
    
    // Add user message
    addMessage('user', userMessage, requestType);
    
    // Vérifier si c'est une commande directe (bash simple)
    const directCommands = ['ls', 'pwd', 'cat', 'echo', 'whoami', 'date', 'git status', 'npm --version', 'node --version', 'help'];
    const isDirectCommand = requestType === 'bash' && directCommands.some(cmd => {
      const userCmd = userMessage.toLowerCase().trim();
      return userCmd === cmd || userCmd.startsWith(cmd + ' ');
    });
    
    // Si c'est une commande directe, l'exécuter immédiatement dans le terminal aussi
    if (isDirectCommand) {
      addMessage('system', `⚡ Exécution de la commande: ${userMessage}`);
      setTimeout(() => {
        onAgentRequest(userMessage);
      }, 500); // Délai court pour l'affichage
    }
    
    setIsProcessing(true);

    try {
      const prompt = prompts[requestType].replace('{query}', userMessage);
      console.log('Prompt envoyé:', prompt.substring(0, 100) + '...');
      
      // Message temporaire pendant le traitement
      const processingMessage = `🤖 Traitement ${requestType === 'bash' ? 'de la commande' : requestType === 'complex' ? 'du projet' : 'de votre question'}...`;
      addMessage('agent', processingMessage);
      
      const response = await callAI(prompt, requestType);
      console.log('Réponse reçue:', response);
      
      // Remplacer le message de traitement par la vraie réponse
      setMessages(prev => prev.slice(0, -1));
      
      if (requestType === 'bash' && response.command) {
        if (isDangerousCommand(response.command)) {
          setPendingConfirmation(response.command);
          addMessage('confirmation', `⚠️ COMMANDE DANGEREUSE DÉTECTÉE:\n\n${response.command}\n\nCette commande peut être dangereuse. Voulez-vous vraiment l'exécuter ?`, requestType, response.command);
        } else {
          addMessage('agent', `📝 **Réponse DeepSeek:**\n${response.content}\n\n✅ **Commande à exécuter:**\n\`${response.command}\``);
          // Attendre un peu avant d'exécuter pour laisser l'utilisateur voir la réponse
          setTimeout(() => {
            onAgentRequest(response.command!);
            addMessage('system', `⚡ Commande exécutée: ${response.command}`);
          }, 2000);
        }
      } else if (requestType === 'complex') {
        addMessage('agent', `🧠 **Plan TDD généré:**\n${response.content}`);
        
        // Démarrage du processus TDD si une commande est détectée
        if (response.command) {
          setTimeout(() => {
            addMessage('agent', `🏗️ **Étape 1:** Création de l'environnement...\n\`${response.command}\``);
            onAgentRequest(response.command!);
          }, 2000);
        }
        
      } else {
        // Chat général
        addMessage('agent', `💬 **Réponse:**\n${response.content}`);
      }
      
      setCurrentRequestType(null);
      
    } catch (error) {
      console.error('Erreur dans handleSendMessage:', error);
      // Remplacer le message de traitement par l'erreur
      setMessages(prev => prev.slice(0, -1));
      addMessage('agent', `❌ **Erreur:** ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmDangerousCommand = (confirm: boolean) => {
    if (pendingConfirmation) {
      if (confirm) {
        addMessage('agent', `✅ Commande dangereuse confirmée et exécutée: ${pendingConfirmation}`);
        onAgentRequest(pendingConfirmation);
      } else {
        addMessage('agent', '❌ Commande dangereuse annulée par l&apos;utilisateur.');
      }
      setPendingConfirmation(null);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const typeToUse = currentRequestType || persistentMode;
      if (typeToUse) {
        handleSendMessage(typeToUse);
      }
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // Navigation dans l'historique
  const navigateHistory = (direction: 'up' | 'down') => {
    if (inputHistory.length === 0) return;
    
    if (direction === 'up') {
      if (currentHistoryIndex === -1) {
        // Sauvegarder le message en cours comme brouillon
        setDraftMessage(inputValue);
        setCurrentHistoryIndex(0);
        setInputValue(inputHistory[0]);
      } else if (currentHistoryIndex < inputHistory.length - 1) {
        setCurrentHistoryIndex(currentHistoryIndex + 1);
        setInputValue(inputHistory[currentHistoryIndex + 1]);
      }
    } else { // down
      if (currentHistoryIndex > 0) {
        setCurrentHistoryIndex(currentHistoryIndex - 1);
        setInputValue(inputHistory[currentHistoryIndex - 1]);
      } else if (currentHistoryIndex === 0) {
        // Retourner au brouillon
        setCurrentHistoryIndex(-1);
        setInputValue(draftMessage);
      }
    }
  };

  const getTypeColor = (type: 'complex' | 'bash' | 'general'): string => {
    switch (type) {
      case 'complex': return 'bg-purple-600';
      case 'bash': return 'bg-green-600';
      case 'general': return 'bg-blue-600';
      default: return 'bg-gray-600';
    }
  };

  const getTypeLabel = (type: 'complex' | 'bash' | 'general'): string => {
    switch (type) {
      case 'complex': return 'Tâche Complexe';
      case 'bash': return 'Commande Bash';
      case 'general': return 'Chat Général';
      default: return 'Message';
    }
  };

  return (
    <div className={`flex flex-col h-full bg-gray-900 ${className}`}>

      {/* Settings Panel */}
      {showSettings && (
        <Card className="m-4 bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Configuration
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-white p-1 h-auto"
              >
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Prompts Settings */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-2">Prompts personnalisés</h4>
              {Object.entries(prompts).map(([key, prompt]) => (
                <div key={key} className="mb-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-400 capitalize">{key}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingPrompt(key as 'bash' | 'complex' | 'general');
                        setTempPrompt(prompt);
                      }}
                      className="text-blue-400 hover:text-blue-300"
                    >
                      <Edit3 className="w-3 h-3" />
                    </Button>
                  </div>
                  {editingPrompt === key ? (
                    <div className="space-y-2">
                      <Textarea
                        value={tempPrompt}
                        onChange={(e) => setTempPrompt(e.target.value)}
                        className="bg-gray-700 border-gray-600 text-white text-xs"
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setPrompts(prev => ({ ...prev, [key]: tempPrompt }));
                            setEditingPrompt(null);
                          }}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          Sauvegarder
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingPrompt(null)}
                          className="text-gray-400"
                        >
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-300 bg-gray-700 p-2 rounded truncate">
                      {prompt.substring(0, 100)}...
                    </p>
                  )}
                </div>
              ))}
            </div>
            
            {/* Dangerous Commands Settings */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-2">Commandes dangereuses</h4>
              <div className="flex flex-wrap gap-1 mb-2">
                {dangerousCommands.map((cmd, index) => (
                  <Badge 
                    key={index} 
                    variant="destructive" 
                    className="text-xs cursor-pointer"
                    onClick={() => {
                      setDangerousCommands(prev => prev.filter((_, i) => i !== index));
                    }}
                  >
                    {cmd} ✕
                  </Badge>
                ))}
              </div>
              <Input
                placeholder="Ajouter une commande dangereuse..."
                className="bg-gray-700 border-gray-600 text-white text-sm"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    const value = (e.target as HTMLInputElement).value;
                    if (value && !dangerousCommands.includes(value)) {
                      setDangerousCommands(prev => [...prev, value]);
                      (e.target as HTMLInputElement).value = '';
                    }
                  }
                }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {messages.map((message) => (
          <div key={message.id} className={`flex items-start space-x-3 ${
            message.type === 'user' ? 'justify-end' : 'justify-start'
          }`}>
            {message.type !== 'user' && (
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                message.type === 'agent' ? 'bg-blue-600' : 
                message.type === 'confirmation' ? 'bg-red-600' : 'bg-gray-600'
              }`}>
                {message.type === 'agent' ? (
                  <Bot className="w-4 h-4 text-white" />
                ) : message.type === 'confirmation' ? (
                  <AlertTriangle className="w-4 h-4 text-white" />
                ) : (
                  <div className="w-2 h-2 bg-white rounded-full" />
                )}
              </div>
            )}
            
            <div className={`max-w-xs lg:max-w-md ${message.type === 'user' ? 'order-1' : ''}`}>
              {message.requestType && (
                <Badge className={`${getTypeColor(message.requestType)} text-white text-xs mb-1`}>
                  {getTypeLabel(message.requestType)}
                </Badge>
              )}
              <div className={`px-4 py-2 rounded-lg ${
                message.type === 'user' ? 'bg-blue-600 text-white' :
                message.type === 'confirmation' ? 'bg-red-700 text-white' :
                message.type === 'agent' ? 'bg-gray-700 text-white' :
                'bg-gray-800 text-gray-300 text-sm'
              }`}>
                <p className="whitespace-pre-wrap">{message.content}</p>
                {message.type === 'confirmation' && message.pendingCommand && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => confirmDangerousCommand(true)}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Confirmer
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => confirmDangerousCommand(false)}
                      className="text-gray-300 hover:text-white"
                    >
                      <XCircle className="w-3 h-3 mr-1" />
                      Annuler
                    </Button>
                  </div>
                )}
                <p className={`text-xs mt-1 ${
                  message.type === 'user' ? 'text-blue-200' : 'text-gray-400'
                }`}>
                  {formatTime(message.timestamp)}
                </p>
              </div>
            </div>

            {message.type === 'user' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
        ))}
        
        {isProcessing && (
          <div className="flex items-start space-x-3 justify-start">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
              <Loader className="w-4 h-4 animate-spin" />
              <span>L'agent traite votre demande...</span>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Interface de chat avec input en bas et boutons */}
      <div className="border-t border-gray-700">
        <div className="p-4">
          <div className="flex items-center gap-3">
            {/* Input de saisie avec boutons de navigation historique */}
            <div className="flex-1 relative">
              <Textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  // Reset l'historique si on modifie le texte
                  if (currentHistoryIndex !== -1) {
                    setCurrentHistoryIndex(-1);
                    setDraftMessage(e.target.value);
                  }
                }}
                onKeyPress={handleKeyPress}
                placeholder={currentRequestType || persistentMode ? 
                  `Mode ${getTypeLabel(currentRequestType || persistentMode)} sélectionné - Tapez votre message...` : 
                  "Tapez votre message puis cliquez sur un type de tâche..."}
                className="flex-1 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[180px] resize-none overflow-y-auto pr-12"
                rows={7}
              />
              
              {/* Boutons de navigation dans l'historique */}
              {inputHistory.length > 0 && (
                <div className="absolute right-2 top-2 flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigateHistory('up')}
                    disabled={currentHistoryIndex >= inputHistory.length - 1}
                    className="p-1 h-auto text-gray-400 hover:text-white hover:bg-gray-700"
                    title="Message précédent (↑)"
                  >
                    <ChevronUp className="w-3 h-3" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigateHistory('down')}
                    disabled={currentHistoryIndex === -1}
                    className="p-1 h-auto text-gray-400 hover:text-white hover:bg-gray-700"
                    title="Message suivant (↓)"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </div>
              )}
            </div>
            
            {/* 3 boutons à droite */}
            <div className="flex flex-col gap-2">
              <Button
                onClick={() => {
                  const newMode = persistentMode === 'complex' ? null : 'complex';
                  setPersistentMode(newMode);
                  setCurrentRequestType(newMode);
                  if (inputValue.trim() && newMode) {
                    handleSendMessage('complex');
                  }
                }}
                title="Tâche Complexe - Développement TDD complet avec tests"
                className={`px-3 py-2 h-auto ${(currentRequestType === 'complex' || persistentMode === 'complex') ? 'bg-purple-700' : 'bg-purple-600 hover:bg-purple-700'} text-white`}
                disabled={isProcessing}
              >
                <Brain className="w-4 h-4 mr-1" />
                Complexe
              </Button>
              
              <Button
                onClick={() => {
                  const newMode = persistentMode === 'bash' ? null : 'bash';
                  setPersistentMode(newMode);
                  setCurrentRequestType(newMode);
                  if (inputValue.trim() && newMode) {
                    handleSendMessage('bash');
                  }
                }}
                title="Commande Bash - Génération et exécution de commandes shell"
                className={`px-3 py-2 h-auto ${(currentRequestType === 'bash' || persistentMode === 'bash') ? 'bg-green-700' : 'bg-green-600 hover:bg-green-700'} text-white`}
                disabled={isProcessing}
              >
                <Terminal className="w-4 h-4 mr-1" />
                Bash
              </Button>
              
              <Button
                onClick={() => {
                  const newMode = persistentMode === 'general' ? null : 'general';
                  setPersistentMode(newMode);
                  setCurrentRequestType(newMode);
                  if (inputValue.trim() && newMode) {
                    handleSendMessage('general');
                  }
                }}
                title="Chat Général - Discussion et conseils techniques"
                className={`px-3 py-2 h-auto ${(currentRequestType === 'general' || persistentMode === 'general') ? 'bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'} text-white`}
                disabled={isProcessing}
              >
                <MessageSquare className="w-4 h-4 mr-1" />
                Chat
              </Button>
            </div>
          </div>
          
          {/* Badge de type sélectionné */}
          {(currentRequestType || persistentMode) && (
            <div className="mt-2 flex items-center justify-between">
              <Badge className={`${getTypeColor(currentRequestType || persistentMode)} text-white text-xs`}>
                {getTypeLabel(currentRequestType || persistentMode)} sélectionné {persistentMode ? '(persistant)' : ''}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCurrentRequestType(null);
                  setPersistentMode(null);
                }}
                className="text-gray-400 hover:text-white text-xs h-6"
              >
                Annuler
              </Button>
            </div>
          )}
        </div>
        
        {/* Barre d'outils avec boutons Files, Context, Stream et Paramètres */}
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between border-t border-gray-700 pt-3">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowFilesMCP(!showFilesMCP);
                  if (!showFilesMCP) {
                    addMessage('agent', '📁 Fonctionnalité Files activée ! L&apos;agent peut maintenant lire et analyser tous les fichiers du répertoire courant.');
                  }
                }}
                title="Files - Analyser les fichiers du projet"
                className={`p-2 rounded flex items-center gap-2 ${
                  showFilesMCP 
                    ? 'text-orange-400 bg-orange-900/20' 
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <FileSearch className="w-4 h-4" />
                <span className="text-xs">Files</span>
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setContextEnabled(!contextEnabled)}
                title={`Context ${contextEnabled ? 'activé' : 'désactivé'} - Inclure le contexte du répertoire dans les requêtes`}
                className={`p-2 rounded flex items-center gap-2 ${contextEnabled ? 'text-green-400 bg-green-900/20' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
              >
                {contextEnabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                <span className="text-xs">Context</span>
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStreamEnabled(!streamEnabled)}
                title={`Stream ${streamEnabled ? 'activé' : 'désactivé'} - Réponses en temps réel`}
                className={`p-2 rounded flex items-center gap-2 ${streamEnabled ? 'text-blue-400 bg-blue-900/20' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
              >
                <Zap className="w-4 h-4" />
                <span className="text-xs">Stream</span>
              </Button>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              title="Paramètres - Configurer les prompts"
              className="text-gray-400 hover:text-white hover:bg-gray-800 p-2 rounded"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedChat;
