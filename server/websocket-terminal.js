const { WebSocketServer } = require('ws');
const { spawn } = require('node-pty');
const os = require('os');

const PORT = 3001;
const PATH = '/terminal';

// Créer le serveur WebSocket
const wss = new WebSocketServer({ 
  port: PORT,
  path: PATH
});

console.log(`Terminal WebSocket server started on ws://localhost:${PORT}${PATH}`);

// Map pour stocker les terminaux actifs
const terminals = new Map();

wss.on('connection', function connection(ws) {
  console.log('New terminal connection established');
  
  // Générer un ID unique pour ce terminal
  const terminalId = Math.random().toString(36).substring(2, 15);
  
  try {
    // Déterminer le shell par défaut
    const shell = process.env.SHELL || (os.platform() === 'win32' ? 'powershell.exe' : '/bin/bash');
    const cwd = process.env.HOME || process.env.USERPROFILE || os.homedir();
    
    // Créer un processus pty
    const ptyProcess = spawn(shell, [], {
      name: 'xterm-color',
      cols: 80,
      rows: 24,
      cwd: cwd,
      env: {
        ...process.env,
        TERM: 'xterm-256color',
        COLORTERM: 'truecolor',
      }
    });

    // Stocker le terminal
    terminals.set(terminalId, {
      process: ptyProcess,
      cwd: cwd,
      shell: shell
    });

    console.log(`Created terminal ${terminalId} with shell ${shell} in ${cwd}`);

    // Envoyer un message de bienvenue
    ws.send(JSON.stringify({
      type: 'output',
      content: `\x1b[32mWelcome to Warp Clone Terminal!\x1b[0m\r\n`
    }));

    // Transmettre la sortie du processus vers le client
    ptyProcess.onData((data) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({
          type: 'output',
          content: data
        }));
      }
    });

    // Gérer les messages du client
    ws.on('message', function message(data) {
      try {
        const msg = JSON.parse(data);
        
        switch(msg.type) {
          case 'input':
            // Envoyer l'entrée au processus pty
            ptyProcess.write(msg.content);
            break;
            
          case 'resize':
            // Redimensionner le terminal
            if (msg.cols && msg.rows) {
              ptyProcess.resize(msg.cols, msg.rows);
            }
            break;
            
          case 'signal':
            // Envoyer un signal au processus
            if (msg.signal === 'SIGINT') {
              ptyProcess.kill('SIGINT');
            } else if (msg.signal === 'SIGTERM') {
              ptyProcess.kill('SIGTERM');
            }
            break;
            
          default:
            console.warn('Unknown message type:', msg.type);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          content: `Error: ${error.message}\r\n`
        }));
      }
    });

    // Gérer la fermeture de la connexion WebSocket
    ws.on('close', function close() {
      console.log(`Terminal connection ${terminalId} closed`);
      cleanupTerminal(terminalId);
    });

    // Gérer les erreurs WebSocket
    ws.on('error', function error(err) {
      console.error('WebSocket error:', err);
      cleanupTerminal(terminalId);
    });

    // Gérer la fermeture du processus pty
    ptyProcess.onExit((exitCode, signal) => {
      console.log(`Terminal ${terminalId} exited with code ${exitCode}, signal ${signal}`);
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({
          type: 'output',
          content: `\r\n\x1b[33mProcess exited with code ${exitCode}\x1b[0m\r\n`
        }));
        ws.close();
      }
      cleanupTerminal(terminalId);
    });

  } catch (error) {
    console.error('Failed to create terminal process:', error);
    ws.send(JSON.stringify({
      type: 'error',
      content: `Failed to create terminal: ${error.message}\r\n`
    }));
    ws.close();
  }
});

// Fonction pour nettoyer un terminal
function cleanupTerminal(terminalId) {
  const terminal = terminals.get(terminalId);
  if (terminal) {
    try {
      if (terminal.process && !terminal.process.killed) {
        terminal.process.kill();
      }
    } catch (error) {
      console.error('Error cleaning up terminal:', error);
    }
    terminals.delete(terminalId);
    console.log(`Cleaned up terminal ${terminalId}`);
  }
}

// Gérer l'arrêt propre du serveur
function shutdown() {
  console.log('Shutting down WebSocket server...');
  
  // Nettoyer tous les terminaux
  for (const [terminalId] of terminals) {
    cleanupTerminal(terminalId);
  }
  
  wss.close(() => {
    console.log('WebSocket server closed');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Afficher les statistiques toutes les 30 secondes
setInterval(() => {
  console.log(`Active terminals: ${terminals.size}`);
}, 30000);

console.log('WebSocket Terminal Server ready!');
