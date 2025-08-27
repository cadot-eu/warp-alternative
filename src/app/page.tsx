'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import EnhancedChat from '@/components/chat/EnhancedChat';
import { 
  Terminal as TerminalIcon, 
  Bot,
  Brain,
  Search,
  Database,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { DeepSeekService } from '@/services/deepseek';

// Import dynamique du composant Terminal pour éviter le SSR
const Terminal = dynamic(() => import('@/components/terminal/Terminal'), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center text-gray-400">
      <div className="animate-pulse">Loading terminal...</div>
    </div>
  ),
});

export default function Home() {
  const [connectedServices, setConnectedServices] = useState({
    deepseek: false,
    linear: false,
    webSearch: false,
    rag: false,
  });
  const [servicesLoading, setServicesLoading] = useState(true);
  const [chatPanelExpanded, setChatPanelExpanded] = useState(false);
  const terminalRef = useRef<any>(null);

  useEffect(() => {
    // Tester réellement les services
    const testServices = async () => {
      setServicesLoading(true);
      
      try {
        // Test DeepSeek API
        console.log('Test de connexion DeepSeek...');
        const deepseekConnected = await DeepSeekService.testConnection();
        console.log('DeepSeek connecté:', deepseekConnected);
        
        // Test Tavily API si disponible
        const tavilyKey = process.env.NEXT_PUBLIC_TAVILY_API_KEY;
        let webSearchConnected = false;
        if (tavilyKey && tavilyKey !== 'your_tavily_api_key_here') {
          try {
            // Test simple de l'API Tavily
            const tavilyResponse = await fetch('https://api.tavily.com/search', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tavilyKey}`
              },
              body: JSON.stringify({
                api_key: tavilyKey,
                query: 'test',
                max_results: 1
              })
            });
            webSearchConnected = tavilyResponse.ok;
          } catch (error) {
            console.log('Test Tavily échoué:', error);
            webSearchConnected = false;
          }
        }
        
        // RAG/OpenAI test
        const openaiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
        let ragConnected = false;
        if (openaiKey && openaiKey !== 'your_openai_api_key_here') {
          ragConnected = true; // Supposer que la clé est valide si configurée
        }
        
        setConnectedServices({
          deepseek: deepseekConnected,
          linear: false, // Pas implémenté pour le moment
          webSearch: webSearchConnected,
          rag: ragConnected,
        });
        
      } catch (error) {
        console.error('Erreur lors du test des services:', error);
        setConnectedServices({
          deepseek: false,
          linear: false,
          webSearch: false,
          rag: false,
        });
      } finally {
        setServicesLoading(false);
      }
    };
    
    testServices();
  }, []);

  const handleAgentRequest = (request: string) => {
    console.log('Agent request:', request);
    // Transmettre la commande au terminal
    if (terminalRef.current && terminalRef.current.executeCommand) {
      terminalRef.current.executeCommand(request);
    }
  };

  const statusIndicator = (connected: boolean, loading: boolean = false) => {
    if (loading) {
      return <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />;
    }
    return <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />;
  };

  return (
    <div className="h-screen bg-gray-900 text-white flex flex-col">

      {/* Main Content - Split View */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel - Agent/Chat */}
        <div className={`${chatPanelExpanded ? 'w-2/3' : 'w-1/3'} border-r border-gray-700 flex flex-col transition-all duration-300`}>
          <div className="flex-1 overflow-hidden">
            <EnhancedChat 
              onAgentRequest={handleAgentRequest}
              workingDir="/home/michael/git/warp-clone"
              className="h-full"
              deepseekConnected={connectedServices.deepseek}
            />
          </div>
        </div>

        {/* Right Panel - Terminal */}
        <div className={`${chatPanelExpanded ? 'w-1/3' : 'w-2/3'} flex flex-col transition-all duration-300`}>
          <div className="flex-1 overflow-hidden">
            <Terminal 
              ref={terminalRef}
              className="h-full w-full"
              onCommand={(cmd) => console.log('Command:', cmd)}
              onOutput={(output) => console.log('Output:', output)}
            />
          </div>
        </div>
      </main>

      {/* Status Bar */}
      <footer className="h-8 bg-gray-800 border-t border-gray-700 flex items-center justify-between px-4 text-xs text-gray-400">
        <div className="flex items-center space-x-4">
          <span className="text-green-400">
            Assistant IA prêt - Posez vos questions ou demandez des tâches
          </span>
          <span>•</span>
          <span>Memory: 45MB</span>
          <span>•</span>
          <span>/home/michael/git/warp-clone</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>Port: 3000</span>
          <span>•</span>
          <span>Agent: Actif</span>
        </div>
      </footer>
    </div>
  );
}
