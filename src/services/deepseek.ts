// Service pour les appels à DeepSeek API
export class DeepSeekService {
  private static apiKey = process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY || '';
  private static apiUrl = 'https://api.deepseek.com/v1/chat/completions';

  static async callAPI(prompt: string): Promise<string> {
    try {
      // Vérifier que la clé API est présente
      if (!this.apiKey) {
        throw new Error('Clé API DeepSeek manquante. Veuillez configurer NEXT_PUBLIC_DEEPSEEK_API_KEY.');
      }

      console.log('🚀 Envoi de la requête à DeepSeek API...');
      
      const requestBody = {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1500
      };
      
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Erreur API DeepSeek:', response.status, errorText);
        throw new Error(`Erreur API DeepSeek (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      const responseContent = data.choices?.[0]?.message?.content;
      
      if (!responseContent) {
        throw new Error('Réponse vide de l\'API DeepSeek');
      }
      
      console.log('✅ Réponse reçue de DeepSeek');
      return responseContent;

    } catch (error) {
      console.error('❌ Erreur lors de l\'appel à DeepSeek:', error);
      throw error;
    }
  }

  // Méthode pour tester la connectivité API
  static async testConnection(): Promise<boolean> {
    try {
      const response = await this.callAPI('Hello');
      return response.length > 0;
    } catch (error) {
      console.error('Test de connexion échoué:', error);
      return false;
    }
  }

  // Méthode pour les appels en streaming
  static async callAPIStream(
    prompt: string, 
    onChunk: (chunk: string) => void
  ): Promise<{ content: string; command?: string }> {
    try {
      if (!this.apiKey) {
        throw new Error('Clé API DeepSeek manquante. Veuillez configurer NEXT_PUBLIC_DEEPSEEK_API_KEY.');
      }

      console.log('🚀 Envoi de la requête en streaming à DeepSeek API...');
      
      const requestBody = {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1500,
        stream: true
      };
      
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Erreur API DeepSeek:', response.status, errorText);
        throw new Error(`Erreur API DeepSeek (${response.status}): ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Impossible de lire le stream de réponse');
      }

      const decoder = new TextDecoder();
      let fullContent = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') continue;
              
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  fullContent += content;
                  onChunk(content);
                }
              } catch (parseError) {
                // Ignorer les erreurs de parsing pour les chunks malformés
                console.warn('Erreur de parsing du chunk:', parseError);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      console.log('✅ Streaming terminé');
      
      // Extraire la commande si applicable
      const command = this.extractBashCommand(fullContent);
      
      return {
        content: fullContent,
        command: command || undefined
      };

    } catch (error) {
      console.error('❌ Erreur lors du streaming DeepSeek:', error);
      throw error;
    }
  }




  // Méthode pour extraire la commande bash d'une réponse
  static extractBashCommand(response: string): string | null {
    // Chercher une commande bash dans la réponse
    const bashPatterns = [
      /```bash\n(.*?)\n```/s,
      /```\n(.*?)\n```/s,
      /`([^`]+)`/,
    ];

    for (const pattern of bashPatterns) {
      const match = response.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    // Si pas de pattern trouvé, retourner la réponse telle quelle si elle ressemble à une commande
    const lines = response.split('\n').map(line => line.trim()).filter(line => line);
    for (const line of lines) {
      if (this.looksLikeBashCommand(line)) {
        return line;
      }
    }

    return null;
  }

  private static looksLikeBashCommand(text: string): boolean {
    const bashCommands = [
      'ls', 'cd', 'pwd', 'mkdir', 'rm', 'cp', 'mv', 'cat', 'echo', 'grep',
      'find', 'chmod', 'chown', 'ps', 'kill', 'top', 'df', 'du', 'which',
      'curl', 'wget', 'git', 'npm', 'node', 'python', 'pip', 'docker'
    ];
    
    const firstWord = text.split(' ')[0];
    return bashCommands.includes(firstWord) || text.includes('&&') || text.includes('|');
  }
}
