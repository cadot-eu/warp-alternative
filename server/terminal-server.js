const { WebSocketServer } = require('ws');
const { spawn } = require('node-pty');
const os = require('os');
const path = require('path');

class TerminalServer {
  constructor(port = 3001) {
    this.port = port;
    this.terminals = new Map();
    this.server = http.createServer();
    this.io = new Server(this.server, {
      cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"]
      }
    });
    
    this.setupSocketHandlers();
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log('New terminal connection:', socket.id);

      // Créer un nouveau terminal pour cette connexion
      const terminalId = socket.id;
      const terminal = this.createTerminal(terminalId);
      
      if (terminal) {
        // Envoyer le prompt initial
        socket.emit('terminal-output', {
          type: 'output',
          content: `Welcome to Warp Clone Terminal\r\n${os.userInfo().username}@${os.hostname()}:${process.cwd()}$ `
        });

        // Gérer les messages du client
        socket.on('terminal-input', (data) => {
          this.handleTerminalInput(terminalId, data, socket);
        });

        socket.on('terminal-resize', (data) => {
          this.handleTerminalResize(terminalId, data);
        });

        socket.on('disconnect', () => {
          console.log('Terminal disconnected:', terminalId);
          this.cleanupTerminal(terminalId);
        });
      }
    });
  }

  createTerminal(terminalId) {
    try {
      const shell = process.env.SHELL || (process.platform === 'win32' ? 'powershell.exe' : 'bash');
      const cwd = process.cwd();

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
      this.terminals.set(terminalId, {
        process: ptyProcess,
        cwd: cwd,
        shell: shell
      });

      // Écouter les données du processus
      ptyProcess.onData((data) => {
        const socket = this.io.sockets.sockets.get(terminalId);
        if (socket) {
          socket.emit('terminal-output', {
            type: 'output',
            content: data
          });
        }
      });

      // Gérer la fermeture du processus
      ptyProcess.onExit((exitCode, signal) => {
        console.log(`Terminal ${terminalId} exited with code ${exitCode}, signal ${signal}`);
        this.cleanupTerminal(terminalId);
      });

      return ptyProcess;
    } catch (error) {
      console.error('Failed to create terminal:', error);
      return null;
    }
  }

  handleTerminalInput(terminalId, data, socket) {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      console.error('Terminal not found:', terminalId);
      return;
    }

    try {
      const { type, content, signal } = data;

      switch (type) {
        case 'input':
          terminal.process.write(content);
          break;
          
        case 'signal':
          if (signal === 'SIGINT') {
            terminal.process.kill('SIGINT');
          } else if (signal === 'SIGTERM') {
            terminal.process.kill('SIGTERM');
          }
          break;
          
        default:
          console.warn('Unknown input type:', type);
      }
    } catch (error) {
      console.error('Error handling terminal input:', error);
      socket.emit('terminal-output', {
        type: 'error',
        content: `Error: ${error.message}\r\n`
      });
    }
  }

  handleTerminalResize(terminalId, data) {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      console.error('Terminal not found for resize:', terminalId);
      return;
    }

    try {
      const { cols, rows } = data;
      terminal.process.resize(cols || 80, rows || 24);
    } catch (error) {
      console.error('Error resizing terminal:', error);
    }
  }

  cleanupTerminal(terminalId) {
    const terminal = this.terminals.get(terminalId);
    if (terminal) {
      try {
        if (terminal.process && !terminal.process.killed) {
          terminal.process.kill();
        }
      } catch (error) {
        console.error('Error cleaning up terminal:', error);
      }
      this.terminals.delete(terminalId);
    }
  }

  start() {
    this.server.listen(this.port, () => {
      console.log(`Terminal server running on port ${this.port}`);
    });
  }

  stop() {
    // Nettoyer tous les terminaux
    for (const [terminalId] of this.terminals) {
      this.cleanupTerminal(terminalId);
    }
    
    this.server.close();
    console.log('Terminal server stopped');
  }
}

// Créer et démarrer le serveur si ce fichier est exécuté directement
if (require.main === module) {
  const server = new TerminalServer();
  
  // Gérer l'arrêt propre
  process.on('SIGTERM', () => {
    console.log('Received SIGTERM, shutting down gracefully');
    server.stop();
    process.exit(0);
  });

  process.on('SIGINT', () => {
    console.log('Received SIGINT, shutting down gracefully');
    server.stop();
    process.exit(0);
  });

  server.start();
}

module.exports = TerminalServer;
