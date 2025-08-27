'use client';

import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { SearchAddon } from '@xterm/addon-search';
import '@xterm/xterm/css/xterm.css';
import { TerminalSession } from '@/types';

interface TerminalProps {
  session?: TerminalSession;
  onCommand?: (command: string) => void;
  onOutput?: (output: string) => void;
  className?: string;
}

interface TerminalRef {
  executeCommand: (command: string) => void;
  clear: () => void;
  focus: () => void;
}

export const Terminal = forwardRef<TerminalRef, TerminalProps>(({ 
  session,
  onCommand,
  onOutput,
  className = ''
}, ref) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [currentPath, setCurrentPath] = useState('/home/michael/git/warp-clone');
  const [currentCommand, setCurrentCommand] = useState('');

  // Simuler un système de fichiers simple avec des fichiers créés
  const [createdFiles, setCreatedFiles] = useState<string[]>([]);
  
  const simulateCommand = (cmd: string): string => {
    const trimmed = cmd.trim();
    
    // Gérer les commandes de création de fichier avec heredoc
    if (trimmed.includes('cat >') && trimmed.includes('<<')) {
      const match = trimmed.match(/cat\s*>\s*(\S+)\s*<<\s*'?(\w+)'?/);
      if (match) {
        const filename = match[1];
        setCreatedFiles(prev => [...prev.filter(f => f !== filename), filename]);
        return `Fichier ${filename} créé avec succès.`;
      }
    }
    
    // Commandes normales
    const [command, ...args] = trimmed.split(' ');
    
    switch (command) {
      case 'ls':
        // Liste complète des fichiers réels du projet
        const baseFiles = [
          // Dossiers
          '.git/',
          '.next/',
          'logs/',
          'node_modules/',
          'public/',
          'server/',
          'src/',
          
          // Fichiers de configuration
          '.env.example',
          '.env.local',
          '.gitignore',
          'eslint.config.mjs',
          'jest.config.js',
          'jest.config.old.js',
          'jest.setup.js',
          'next.config.js',
          'next.config.ts',
          'next-env.d.ts',
          'package.json',
          'package-lock.json',
          'postcss.config.mjs',
          'tailwind.config.ts',
          'tsconfig.json',
          
          // Fichiers de documentation
          'README.md',
          'IMPLEMENTATION_SUMMARY.md',
          'TDD_AGENT_README.md',
          'warp.me',
          
          // Scripts et fichiers de développement
          'demo.js',
          'livre.html',
          'start.sh',
          'stop.sh',
          'test.sh',
          'test-color-fix.js',
          'test-color-manual.js',
          'verify-color-fix.js'
        ];
        
        const allFiles = [...baseFiles, ...createdFiles];
        
        // Gestion des options ls
        const hasLongFormat = args.includes('-l') || args.includes('-la') || args.includes('-al');
        const showHidden = args.includes('-a') || args.includes('-la') || args.includes('-al') || args.includes('-A');
        const hasColor = args.includes('--color') || args.includes('--color=always') || args.includes('--color=auto');
        
        // Filtrer les fichiers cachés si nécessaire
        let filesToShow = showHidden ? allFiles : allFiles.filter(f => !f.startsWith('.'));
        
        if (hasLongFormat) {
          // Format long avec permissions, taille, etc.
          const formatFile = (file: string) => {
            const isDir = file.endsWith('/');
            const permissions = isDir ? 'drwxrwxr-x' : '-rw-rw-r--';
            const size = isDir ? '4096' : Math.floor(Math.random() * 50000) + 100;
            const date = 'août  27 00:31';
            const cleanName = file.endsWith('/') ? file.slice(0, -1) : file;
            
            let displayName = cleanName;
            if (hasColor) {
              if (isDir) {
                displayName = `\x1b[34m${cleanName}\x1b[0m`; // Bleu pour les dossiers
              } else if (file.endsWith('.js') || file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.sh')) {
                displayName = `\x1b[33m${cleanName}\x1b[0m`; // Jaune pour les fichiers exécutables/code
              } else if (file.endsWith('.json')) {
                displayName = `\x1b[35m${cleanName}\x1b[0m`; // Magenta pour JSON
              } else if (file.endsWith('.md')) {
                displayName = `\x1b[36m${cleanName}\x1b[0m`; // Cyan pour markdown
              } else if (file.endsWith('.html') || file.endsWith('.css')) {
                displayName = `\x1b[32m${cleanName}\x1b[0m`; // Vert pour les fichiers web
              }
            }
            
            return `${permissions}  1 warp18 warp18 ${size.toString().padStart(8)} ${date} ${displayName}`;
          };
          
          const header = `total ${Math.floor(filesToShow.length * 4)}`;
          return header + '\n' + filesToShow.map(formatFile).join('\n');
        } else {
          // Format simple
          if (hasColor) {
            return filesToShow.map(file => {
              if (file.endsWith('/')) {
                return `\x1b[34m${file}\x1b[0m`; // Bleu pour les dossiers
              } else if (file.endsWith('.js') || file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.sh')) {
                return `\x1b[33m${file}\x1b[0m`; // Jaune pour les fichiers exécutables/code
              } else if (file.endsWith('.json')) {
                return `\x1b[35m${file}\x1b[0m`; // Magenta pour JSON
              } else if (file.endsWith('.md')) {
                return `\x1b[36m${file}\x1b[0m`; // Cyan pour markdown
              } else if (file.endsWith('.html') || file.endsWith('.css')) {
                return `\x1b[32m${file}\x1b[0m`; // Vert pour les fichiers web
              } else {
                return file; // Couleur par défaut
              }
            }).join('\n');
          }
          
          return filesToShow.join('\n');
        }
      case 'pwd':
        return currentPath;
      case 'cd':
        if (args.length > 0) {
          const newPath = args[0] === '..' 
            ? currentPath.split('/').slice(0, -1).join('/') || '/' 
            : args[0].startsWith('/') 
              ? args[0] 
              : `${currentPath}/${args[0]}`;
          setCurrentPath(newPath);
          return '';
        }
        return '';
      case 'cat':
        if (args.length > 0) {
          const filename = args[0];
          if (filename === 'README.md') {
            return '# Warp Clone\n\nAgentic Development Environment\n\n## Features\n- Terminal intégré\n- Chat avec agent IA\n- Interface unifiée\n\n## Usage\nLancez l\'application et utilisez l\'agent pour vous aider.';
          } else if (createdFiles.includes(filename)) {
            return `Contenu du fichier ${filename} (généré par l'agent)`;
          } else {
            return `cat: ${filename}: No such file or directory`;
          }
        }
        return 'cat: missing file operand';
      case 'clear':
        return 'Clear command disabled - terminal history preserved';
      case 'echo':
        return args.join(' ');
      case 'date':
        return new Date().toString();
      case 'whoami':
        return 'michael';
      case 'node':
        return args.includes('--version') ? 'v18.17.0' : 'Welcome to Node.js v18.17.0.';
      case 'npm':
        return args.includes('--version') ? '9.8.1' : 'npm <command>\n\nUsage:\n\nnpm install';
      case 'git':
        if (args[0] === 'status') {
          return 'On branch main\nYour branch is up to date with \'origin/main\'.\n\nChanges not staged for commit:\n  modified:   src/app/page.tsx';
        }
        return 'git version 2.34.1';
      case 'mkdir':
        if (args.length > 0) {
          const dirname = args[0];
          setCreatedFiles(prev => [...prev.filter(f => f !== dirname + '/'), dirname + '/']);
          return '';
        }
        return 'mkdir: missing operand';
      case 'touch':
        if (args.length > 0) {
          const filename = args[0];
          setCreatedFiles(prev => [...prev.filter(f => f !== filename), filename]);
          return '';
        }
        return 'touch: missing file operand';
      case 'rm':
        if (args.length > 0) {
          const filename = args[0];
          setCreatedFiles(prev => prev.filter(f => f !== filename));
          return '';
        }
        return 'rm: missing operand';
      case 'cp':
        if (args.length >= 2) {
          const source = args[0];
          const dest = args[1];
          if (createdFiles.includes(source) || ['README.md', 'package.json'].includes(source)) {
            setCreatedFiles(prev => [...prev.filter(f => f !== dest), dest]);
            return '';
          }
          return `cp: cannot stat '${source}': No such file or directory`;
        }
        return 'cp: missing file operand';
      case 'mv':
        if (args.length >= 2) {
          const source = args[0];
          const dest = args[1];
          if (createdFiles.includes(source)) {
            setCreatedFiles(prev => [...prev.filter(f => f !== source), dest]);
            return '';
          }
          return `mv: cannot stat '${source}': No such file or directory`;
        }
        return 'mv: missing file operand';
      case 'grep':
        if (args.length >= 2) {
          const pattern = args[0];
          const file = args[1];
          if (file === 'README.md') {
            const lines = ['# Warp Clone', '', 'Agentic Development Environment', '', '## Features', '- Terminal intégré', '- Chat avec agent IA', '- Interface unifiée'];
            const matches = lines.filter(line => line.toLowerCase().includes(pattern.toLowerCase()));
            return matches.join('\n');
          }
          return `grep: ${file}: No such file or directory`;
        }
        return 'grep: missing operand';
      case 'find':
        if (args.length > 0) {
          const path = args[0];
          const allFiles = ['src/', 'package.json', 'README.md', 'next.config.js', 'tailwind.config.js', 'tsconfig.json', ...createdFiles];
          if (args.includes('-name') && args.length >= 3) {
            const namePattern = args[args.indexOf('-name') + 1];
            return allFiles.filter(f => f.includes(namePattern.replace('*', ''))).join('\n');
          }
          return allFiles.join('\n');
        }
        return 'find: missing operand';
      case 'ps':
        return 'PID TTY          TIME CMD\n1234 pts/0    00:00:01 bash\n5678 pts/0    00:00:00 node\n9012 pts/0    00:00:00 ps';
      case 'top':
        return 'Tasks: 3 total, 1 running, 2 sleeping, 0 stopped, 0 zombie\nCpu(s):  2.1%us,  1.0%sy,  0.0%ni, 96.9%id\nMem:  8192000k total, 2048000k used, 6144000k free\n\nPID USER      PR  NI  VIRT  RES  SHR S %CPU %MEM    TIME+  COMMAND\n1234 michael   20   0 15628 2048 1024 S  0.7  0.1   0:01.23 bash';
      case 'df':
        return 'Filesystem     1K-blocks    Used Available Use% Mounted on\n/dev/sda1       51475068 12345678  36789012  26% /\ntmpfs            4096000        0   4096000   0% /dev/shm';
      case 'du':
        return '4\t./src\n8\t./node_modules\n1\t./README.md\n13\t.';
      case 'which':
        if (args.length > 0) {
          const cmdName = args[0];
          const knownCommands = ['ls', 'cat', 'echo', 'node', 'npm', 'git'];
          if (knownCommands.includes(cmdName)) {
            return `/usr/bin/${cmdName}`;
          }
          return '';
        }
        return 'which: missing operand';
      case 'history':
        return '1  ls\n2  pwd\n3  cat README.md\n4  git status\n5  npm install\n6  history';
      case 'curl':
        if (args.length > 0) {
          const url = args[0];
          return `Fetching ${url}...\n<html><head><title>Mock Response</title></head><body>Mock content from ${url}</body></html>`;
        }
        return 'curl: missing URL';
      case 'wget':
        if (args.length > 0) {
          const url = args[0];
          return `--2024-01-01 10:00:00--  ${url}\nResolving example.com... 93.184.216.34\nConnecting to example.com|93.184.216.34|:80... connected.\nHTTP request sent, awaiting response... 200 OK\nLength: unspecified [text/html]\nSaving to: 'index.html'\n\nindex.html saved [1234/1234]`;
        }
        return 'wget: missing URL';
      case 'tar':
        if (args.includes('-czf') && args.length >= 3) {
          const archive = args[args.indexOf('-czf') + 1];
          const files = args.slice(args.indexOf('-czf') + 2);
          return `tar: creating archive '${archive}' with ${files.join(', ')}`;
        } else if (args.includes('-xzf') && args.length >= 2) {
          const archive = args[args.indexOf('-xzf') + 1];
          return `tar: extracting from '${archive}'`;
        }
        return 'tar: missing operand';
      case 'zip':
        if (args.length >= 2) {
          const archive = args[0];
          const files = args.slice(1);
          return `adding: ${files.join('\nadding: ')}\nzip: ${archive} created`;
        }
        return 'zip: missing operand';
      case 'unzip':
        if (args.length > 0) {
          const archive = args[0];
          return `Archive:  ${archive}\n  inflating: file1.txt\n  inflating: file2.txt`;
        }
        return 'unzip: missing operand';
      case 'python':
        if (args.includes('--version')) {
          return 'Python 3.9.7';
        } else if (args.length > 0) {
          const script = args[0];
          return `Running Python script: ${script}\nHello from Python!`;
        }
        return 'Python 3.9.7\nType "help" for more information.';
      case 'pip':
        if (args[0] === 'list') {
          return 'Package         Version\n----------      -------\nnumpy           1.21.0\nrequests        2.25.1';
        } else if (args[0] === 'install' && args.length > 1) {
          return `Collecting ${args[1]}\nInstalling collected packages: ${args[1]}\nSuccessfully installed ${args[1]}`;
        }
        return 'pip <command>\n\nCommands:\n  install    Install packages\n  list       List installed packages';
      case 'docker':
        if (args[0] === 'ps') {
          return 'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES\nabc123def456   nginx     "nginx"   2 hours   Up        80:80     web';
        } else if (args[0] === 'images') {
          return 'REPOSITORY   TAG       IMAGE ID       CREATED       SIZE\nnginx        latest    abc123def456   2 days ago    133MB';
        }
        return 'Docker version 20.10.12\n\nUsage: docker [OPTIONS] COMMAND';
      case 'systemctl':
        if (args[0] === 'status' && args.length > 1) {
          return `● ${args[1]}.service - ${args[1]} daemon\n   Loaded: loaded (/lib/systemd/system/${args[1]}.service; enabled)\n   Active: active (running) since Mon 2024-01-01 10:00:00 UTC; 1h 23min ago`;
        }
        return 'systemctl [OPTIONS] COMMAND';
      case 'service':
        if (args.length >= 2) {
          return `${args[0]} ${args[1]}... done.`;
        }
        return 'service <service> <action>';
      case 'crontab':
        if (args[0] === '-l') {
          return '0 0 * * * /usr/bin/backup.sh\n0 */6 * * * /usr/bin/cleanup.sh';
        }
        return 'crontab: usage error';
      case 'ssh':
        if (args.length > 0) {
          const host = args[0];
          return `Connecting to ${host}...\nConnection established.\nWelcome to ${host}!`;
        }
        return 'ssh: missing hostname';
      case 'scp':
        if (args.length >= 2) {
          const source = args[0];
          const dest = args[1];
          return `Copying ${source} to ${dest}...\nTransfer complete.`;
        }
        return 'scp: missing operand';
      case 'rsync':
        if (args.length >= 2) {
          const source = args[0];
          const dest = args[1];
          return `syncing ${source} to ${dest}\nsent 1,234 bytes  received 56 bytes  2,580.00 bytes/sec`;
        }
        return 'rsync: missing operand';
      case 'uname':
        if (args.includes('-a')) {
          return 'Linux warp-clone 5.15.0-78-generic #85-Ubuntu SMP Fri Jul 7 15:25:09 UTC 2023 x86_64 x86_64 x86_64 GNU/Linux';
        } else if (args.includes('-r')) {
          return '5.15.0-78-generic';
        }
        return 'Linux';
      case 'lsb_release':
        if (args.includes('-a')) {
          return 'Distributor ID: Ubuntu\nDescription: Ubuntu 20.04.6 LTS\nRelease: 20.04\nCodename: focal';
        }
        return 'Ubuntu 20.04.6 LTS';
      case 'uptime':
        return ' 22:52:08 up  2:15,  1 user,  load average: 0.08, 0.03, 0.01';
      case 'free':
        if (args.includes('-h')) {
          return '               total        used        free      shared  buff/cache   available\nMem:           7.8Gi       2.1Gi       4.2Gi       230Mi       1.5Gi       5.3Gi\nSwap:          2.0Gi          0B       2.0Gi';
        }
        return '               total        used        free      shared  buff/cache   available\nMem:        8192000     2156544     4398080      235520     1637376     5534720\nSwap:       2097152           0     2097152';
      case 'lscpu':
        return 'Architecture:                    x86_64\nCPU op-mode(s):                  32-bit, 64-bit\nByte Order:                      Little Endian\nAddress sizes:                   39 bits physical, 48 bits virtual\nCPU(s):                          4\nOn-line CPU(s) list:             0-3\nThread(s) per core:              2\nCore(s) per socket:              2\nSocket(s):                       1\nNUMA node(s):                    1\nVendor ID:                       GenuineIntel\nCPU family:                      6\nModel:                           142\nModel name:                      Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz';
      case 'lsblk':
        return 'NAME   MAJ:MIN RM   SIZE RO TYPE MOUNTPOINT\nsda      8:0    0    50G  0 disk \n├─sda1   8:1    0     1M  0 part \n├─sda2   8:2    0   513M  0 part /boot/efi\n└─sda3   8:3    0  49.5G  0 part /\nsdb      8:16   1   7.5G  0 disk \n└─sdb1   8:17   1   7.5G  0 part';
      case 'mount':
        return '/dev/sda3 on / type ext4 (rw,relatime,errors=remount-ro)\n/dev/sda2 on /boot/efi type vfat (rw,relatime,fmask=0077,dmask=0077,codepage=437,iocharset=iso8859-1,shortname=mixed,errors=remount-ro)\ntmpfs on /tmp type tmpfs (rw,nodev,nosuid,size=819200k)';
      case 'fdisk':
        if (args[0] === '-l') {
          return 'Disk /dev/sda: 50 GiB, 53687091200 bytes, 104857600 sectors\nDisk model: VBOX HARDDISK\nUnits: sectors of 1 * 512 = 512 bytes\nSector size (logical/physical): 512 bytes / 512 bytes\nI/O size (minimum/optimal): 512 bytes / 512 bytes\nDisklabel type: gpt\nDisk identifier: 12345678-1234-1234-1234-123456789012';
        }
        return 'fdisk: you must specify a device';
      case 'lsusb':
        return 'Bus 002 Device 001: ID 1d6b:0003 Linux Foundation 3.0 root hub\nBus 001 Device 003: ID 80ee:0021 VirtualBox USB Tablet\nBus 001 Device 002: ID 80ee:cafe VirtualBox USB Keyboard\nBus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub';
      case 'lspci':
        return '00:00.0 Host bridge: Intel Corporation 440FX - 82441FX PMC [Natoma] (rev 02)\n00:01.0 ISA bridge: Intel Corporation 82371SB PIIX3 ISA [Natoma/Triton II]\n00:01.1 IDE interface: Intel Corporation 82371AB/EB/MB PIIX4 IDE (rev 01)\n00:02.0 VGA compatible controller: InnoTek Systemberatung GmbH VirtualBox Graphics Adapter\n00:03.0 Ethernet controller: Intel Corporation 82540EM Gigabit Ethernet Controller (rev 02)';
      case 'lsmod':
        return 'Module                  Size  Used by\nvboxsf                 45056  1\nvboxguest             348160  2 vboxsf\ndrm                   491520  2\nfuse                  131072  3\nipv6                  491520  46\ncrct10dif_pclmul       16384  1';
      case 'dmesg':
        if (args.includes('-T') || args.includes('--human')) {
          return '[Mon Aug 26 20:36:45 2024] Linux version 5.15.0-78-generic\n[Mon Aug 26 20:36:45 2024] Command line: BOOT_IMAGE=/vmlinuz-5.15.0-78-generic\n[Mon Aug 26 20:36:45 2024] KERNEL supported cpus:\n[Mon Aug 26 20:36:45 2024] Intel GenuineIntel';
        }
        return '[    0.000000] Linux version 5.15.0-78-generic\n[    0.000000] Command line: BOOT_IMAGE=/vmlinuz-5.15.0-78-generic\n[    0.000000] KERNEL supported cpus:\n[    0.000000] Intel GenuineIntel';
      case 'journalctl':
        return '-- Logs begin at Mon 2024-08-26 20:36:45 UTC, end at Mon 2024-08-26 22:52:08 UTC. --\nAug 26 20:36:45 warp-clone systemd[1]: Started Update UTMP about System Runlevel Changes.\nAug 26 20:36:45 warp-clone systemd[1]: Started Network Manager.\nAug 26 20:36:46 warp-clone NetworkManager[456]: <info> NetworkManager (version 1.20.4) is starting...';
      case 'netstat':
        if (args.includes('-tuln')) {
          return 'Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State\ntcp        0      0 127.0.0.1:3001          0.0.0.0:*               LISTEN\ntcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN\ntcp6       0      0 ::1:3001                :::*                    LISTEN\ntcp6       0      0 :::22                   :::*                    LISTEN';
        }
        return 'Active Internet connections (w/o servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State\ntcp        0      0 192.168.1.100:22       192.168.1.1:54321       ESTABLISHED';
      case 'ss':
        if (args.includes('-tuln')) {
          return 'Netid  State   Recv-Q  Send-Q     Local Address:Port    Peer Address:Port\ntcp    LISTEN  0       128        127.0.0.1:3001         0.0.0.0:*\ntcp    LISTEN  0       128        0.0.0.0:22             0.0.0.0:*\ntcp    LISTEN  0       128        [::1]:3001             [::]:*\ntcp    LISTEN  0       128        [::]:22                [::]:*';
        }
        return 'Netid  State      Recv-Q Send-Q  Local Address:Port    Peer Address:Port\ntcp    ESTAB      0      0       192.168.1.100:22       192.168.1.1:54321';
      case 'ip':
        if (args[0] === 'addr' || args[0] === 'a') {
          return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    inet 127.0.0.1/8 scope host lo\n    inet6 ::1/128 scope host\n2: enp0s3: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n    inet 192.168.1.100/24 brd 192.168.1.255 scope global dynamic enp0s3\n    inet6 fe80::a00:27ff:fe4e:66a1/64 scope link';
        } else if (args[0] === 'route' || args[0] === 'r') {
          return 'default via 192.168.1.1 dev enp0s3 proto dhcp metric 100\n192.168.1.0/24 dev enp0s3 proto kernel scope link src 192.168.1.100 metric 100';
        }
        return 'Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }';
      case 'ifconfig':
        return 'enp0s3: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet 192.168.1.100  netmask 255.255.255.0  broadcast 192.168.1.255\n        inet6 fe80::a00:27ff:fe4e:66a1  prefixlen 64  scopeid 0x20<link>\n        ether 08:00:27:4e:66:a1  txqueuelen 1000  (Ethernet)\n\nlo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n        loop  txqueuelen 1000  (Local Loopback)';
      case 'hostname':
        if (args.includes('-f')) {
          return 'warp-clone.local';
        } else if (args.includes('-i')) {
          return '192.168.1.100';
        }
        return 'warp-clone';
      case 'id':
        if (args.length > 0) {
          return `uid=1000(${args[0]}) gid=1000(${args[0]}) groups=1000(${args[0]}),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev),120(lpadmin),131(lxd),132(sambashare)`;
        }
        return 'uid=1000(michael) gid=1000(michael) groups=1000(michael),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev),120(lpadmin),131(lxd),132(sambashare)';
      case 'groups':
        return 'michael adm cdrom sudo dip plugdev lpadmin lxd sambashare';
      case 'sudo':
        if (args.length > 0) {
          return `[sudo] password for michael: `;
        }
        return 'usage: sudo -h | -K | -k | -V';
      case 'su':
        return 'Password: ';
      case 'env':
        return 'USER=michael\nHOME=/home/michael\nSHELL=/bin/bash\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games\nPWD=/home/michael/warp-clone\nLANG=en_US.UTF-8\nTERM=xterm-256color';
      case 'printenv':
        if (args.length > 0) {
          const envVar = args[0];
          const envVars: {[key: string]: string} = {
            'USER': 'michael',
            'HOME': '/home/michael',
            'SHELL': '/bin/bash',
            'PATH': '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
            'PWD': currentPath,
            'LANG': 'en_US.UTF-8',
            'TERM': 'xterm-256color'
          };
          return envVars[envVar] || '';
        }
        return 'USER=michael\nHOME=/home/michael\nSHELL=/bin/bash\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\nPWD=' + currentPath + '\nLANG=en_US.UTF-8\nTERM=xterm-256color';
      case 'export':
        if (args.length > 0) {
          return `export ${args.join(' ')}`;
        }
        return 'declare -x HOME="/home/michael"\ndeclare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\ndeclare -x USER="michael"';
      case 'alias':
        if (args.length === 0) {
          return 'alias ll="ls -alF"\nalias la="ls -A"\nalias l="ls -CF"\nalias grep="grep --color=auto"';
        }
        return `alias ${args.join(' ')}`;
      case 'll':
        return simulateCommand('ls -alF ' + args.join(' '));
      case 'la':
        return simulateCommand('ls -A ' + args.join(' '));
      case 'l':
        return simulateCommand('ls -CF ' + args.join(' '));
      case 'more':
      case 'less':
        if (args.length > 0) {
          const filename = args[0];
          if (filename === 'README.md') {
            return '# Warp Clone\n\nAgentic Development Environment\n\n## Features\n- Terminal intégré\n- Chat avec agent IA\n- Interface unifiée\n\n## Usage\nLancez l\'application et utilisez l\'agent pour vous aider.\n(END)';
          } else if (createdFiles.includes(filename)) {
            return `Contenu du fichier ${filename} (généré par l'agent)\n(END)`;
          } else {
            return `${command}: ${filename}: No such file or directory`;
          }
        }
        return `${command}: missing file operand`;
      case 'head':
        if (args.length > 0) {
          const filename = args[args.length - 1];
          const lines = args.includes('-n') ? parseInt(args[args.indexOf('-n') + 1]) || 10 : 10;
          if (filename === 'README.md') {
            const content = ['# Warp Clone', '', 'Agentic Development Environment', '', '## Features', '- Terminal intégré', '- Chat avec agent IA', '- Interface unifiée', '', '## Usage'];
            return content.slice(0, lines).join('\n');
          }
          return `head: cannot open '${filename}' for reading: No such file or directory`;
        }
        return 'head: missing file operand';
      case 'tail':
        if (args.length > 0) {
          const filename = args[args.length - 1];
          const lines = args.includes('-n') ? parseInt(args[args.indexOf('-n') + 1]) || 10 : 10;
          if (filename === 'README.md') {
            const content = ['# Warp Clone', '', 'Agentic Development Environment', '', '## Features', '- Terminal intégré', '- Chat avec agent IA', '- Interface unifiée', '', '## Usage', 'Lancez l\'application et utilisez l\'agent pour vous aider.'];
            return content.slice(-lines).join('\n');
          }
          return `tail: cannot open '${filename}' for reading: No such file or directory`;
        }
        return 'tail: missing file operand';
      case 'wc':
        if (args.length > 0) {
          const filename = args[args.length - 1];
          if (filename === 'README.md') {
            return '      11      23     156 README.md';
          }
          return `wc: ${filename}: No such file or directory`;
        }
        return 'wc: missing file operand';
      case 'sort':
        if (args.length > 0) {
          const filename = args[0];
          if (filename === 'README.md') {
            return '## Features\n## Usage\n- Chat avec agent IA\n- Interface unifiée\n- Terminal intégré\nAgentic Development Environment\nLancez l\'application et utilisez l\'agent pour vous aider.\n\n\n\n# Warp Clone';
          }
          return `sort: cannot read: ${filename}: No such file or directory`;
        }
        return 'sort: missing file operand';
      case 'uniq':
        return 'uniq: missing operand';
      case 'cut':
        return 'cut: you must specify a list of bytes, characters, or fields';
      case 'awk':
        if (args.length >= 2) {
          return 'awk: simulated output';
        }
        return 'awk: usage: awk [POSIX or GNU style options] -f progfile [--] file ...';
      case 'sed':
        if (args.length >= 2) {
          return 'sed: simulated output';
        }
        return 'sed: missing command';
      case 'tr':
        return 'tr: missing operand';
      case 'chmod':
        if (args.length >= 2) {
          const mode = args[0];
          const files = args.slice(1);
          return `chmod: changing permissions of ${files.join(', ')}: Operation simulated`;
        }
        return 'chmod: missing operand';
      case 'chown':
        if (args.length >= 2) {
          const owner = args[0];
          const files = args.slice(1);
          return `chown: changing ownership of ${files.join(', ')}: Operation simulated`;
        }
        return 'chown: missing operand';
      case 'chgrp':
        if (args.length >= 2) {
          const group = args[0];
          const files = args.slice(1);
          return `chgrp: changing group of ${files.join(', ')}: Operation simulated`;
        }
        return 'chgrp: missing operand';
      case 'ln':
        if (args.length >= 2) {
          const source = args[args.length - 2];
          const dest = args[args.length - 1];
          return `ln: creating link '${dest}' -> '${source}': Operation simulated`;
        }
        return 'ln: missing file operand';
      case 'stat':
        if (args.length > 0) {
          const filename = args[0];
          if (filename === 'README.md') {
            return `  File: README.md\n  Size: 156        Blocks: 8          IO Block: 4096   regular file\nDevice: 801h/2049d  Inode: 123456      Links: 1\nAccess: (0644/-rw-r--r--)  Uid: (1000/michael)   Gid: (1000/michael)\nAccess: 2024-08-26 22:30:00.000000000 +0000\nModify: 2024-08-26 22:30:00.000000000 +0000\nChange: 2024-08-26 22:30:00.000000000 +0000`;
          }
          return `stat: cannot stat '${filename}': No such file or directory`;
        }
        return 'stat: missing operand';
      case 'file':
        if (args.length > 0) {
          const filename = args[0];
          if (filename === 'README.md') {
            return 'README.md: UTF-8 Unicode text';
          } else if (filename.endsWith('.js')) {
            return `${filename}: ASCII text`;
          } else if (filename.endsWith('.json')) {
            return `${filename}: JSON data`;
          } else if (filename.endsWith('/')) {
            return `${filename}: directory`;
          }
          return `file: cannot open '${filename}' (No such file or directory)`;
        }
        return 'file: missing operand';
      case 'type':
        if (args.length > 0) {
          const cmdName = args[0];
          const builtins = ['cd', 'echo', 'export', 'history', 'pwd', 'type'];
          if (builtins.includes(cmdName)) {
            return `${cmdName} is a shell builtin`;
          }
          const commands = ['ls', 'cat', 'grep', 'find', 'git', 'npm', 'node'];
          if (commands.includes(cmdName)) {
            return `${cmdName} is /usr/bin/${cmdName}`;
          }
          return `bash: type: ${cmdName}: not found`;
        }
        return 'type: missing operand';
      case 'apropos':
        if (args.length > 0) {
          return `${args[0]} (1) - simulated manual page description for ${args[0]}`;
        }
        return 'apropos: missing keyword';
      case 'man':
        if (args.length > 0) {
          const cmd = args[0];
          return `NAME\n       ${cmd} - manual page for ${cmd}\n\nSYNOPSIS\n       ${cmd} [options]\n\nDESCRIPTION\n       This is a simulated manual page for ${cmd}.\n\n(Manual page simulation - press 'q' to quit)`;
        }
        return 'What manual page do you want?';
      case 'info':
        if (args.length > 0) {
          return `This is the info document for ${args[0]}. (Simulated)`;
        }
        return 'info: missing topic';
      case 'jobs':
        return 'No active jobs';
      case 'bg':
        return 'bash: bg: no current job';
      case 'fg':
        return 'bash: fg: no current job';
      case 'nohup':
        if (args.length > 0) {
          return `nohup: ignoring input and appending output to 'nohup.out'`;
        }
        return 'nohup: missing operand';
      case 'screen':
        return 'Screen version 4.08.00 (GNU) 05-Feb-20\nCopyright (c) 2018-2020 Alexander Naumov, Amadeusz Slawinski\nUsage: screen [-options] [cmd [args]]';
      case 'tmux':
        return 'usage: tmux [-2CluvV] [-c shell-command] [-f file] [-L socket-name]';
      case 'kill':
        if (args.length > 0) {
          return `kill: (${args.join(' ')}) - No such process (simulated)`;
        }
        return 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]';
      case 'killall':
        if (args.length > 0) {
          return `killall: ${args[0]}: no process found`;
        }
        return 'killall: usage: killall [-Z CONTEXT] [-u USER] [-y TIME] [-o TIME] [-eIgiqrvw] [-s SIGNAL] NAME...';
      case 'pkill':
        if (args.length > 0) {
          return `pkill: ${args[0]}: no process found`;
        }
        return 'pkill: usage: pkill [options] <pattern>';
      case 'pgrep':
        if (args.length > 0) {
          return '1234\n5678';
        }
        return 'pgrep: usage: pgrep [options] <pattern>';
      case 'locate':
        if (args.length > 0) {
          return `/usr/share/doc/${args[0]}/README\n/usr/bin/${args[0]}`;
        }
        return 'locate: missing search terms';
      case 'updatedb':
        return 'updatedb: database updated (simulated)';
      case 'whereis':
        if (args.length > 0) {
          const cmd = args[0];
          return `${cmd}: /usr/bin/${cmd} /usr/share/man/man1/${cmd}.1.gz`;
        }
        return 'whereis: missing operand';
      case 'xargs':
        return 'xargs: missing operand';
      case 'tee':
        if (args.length > 0) {
          return `tee: writing to ${args.join(', ')}`;
        }
        return 'tee: missing operand';
      case 'watch':
        if (args.length > 0) {
          return `Every 2.0s: ${args.join(' ')}                    warp-clone: Mon Aug 26 22:52:08 2024\n\n(Simulated watch output)`;
        }
        return 'watch: missing operand';
      case 'time':
        if (args.length > 0) {
          return `\nreal\t0m0.001s\nuser\t0m0.000s\nsys\t0m0.001s`;
        }
        return 'time: missing operand';
      case 'timeout':
        if (args.length >= 2) {
          return `timeout: simulated execution of ${args.slice(1).join(' ')}`;
        }
        return 'timeout: missing operand';
      case 'help':
        return 'Available commands:\n\nFile Operations:\n  ls, pwd, cd, cat, mkdir, touch, rm, cp, mv, find, grep, head, tail, wc, sort, more, less\n  chmod, chown, chgrp, ln, stat, file\n\nSystem Information:\n  ps, top, df, du, free, uptime, uname, lsb_release, lscpu, lsblk, mount, fdisk\n  lsusb, lspci, lsmod, dmesg, journalctl, whoami, id, groups\n\nProcess Management:\n  kill, killall, pkill, pgrep, jobs, bg, fg, nohup, screen, tmux\n\nNetwork:\n  netstat, ss, ip, ifconfig, hostname, ping, curl, wget, ssh, scp, rsync\n\nDevelopment:\n  node, npm, git, python, pip, docker, make, gcc, java\n\nText Processing:\n  grep, awk, sed, tr, cut, uniq\n\nArchive:\n  tar, zip, unzip, gzip, gunzip\n\nSystem:\n  systemctl, service, crontab, sudo, su, env, printenv, export, alias\n\nUtilities:\n  which, whereis, locate, updatedb, type, apropos, man, info, history\n  xargs, tee, watch, time, timeout, date, echo, clear\n\nType "man <command>" for detailed help on any command.';
      default:
        return `bash: ${command}: command not found`;
    }
  };

  useEffect(() => {
    if (!terminalRef.current) return;

    // Initialiser xterm.js
    const xterm = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Fira Code, Monaco, Consolas, monospace',
      theme: {
        background: '#0f0f23',
        foreground: '#e5e5e5',
        cursor: '#7dd3fc',
        selectionBackground: '#264f78',
        black: '#000000',
        red: '#cd3131',
        green: '#0dbc79',
        yellow: '#e5e510',
        blue: '#2472c8',
        magenta: '#bc3fbc',
        cyan: '#11a8cd',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#ffffff',
      },
      allowProposedApi: true,
    });

    // Addons
    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const searchAddon = new SearchAddon();

    xterm.loadAddon(fitAddon);
    xterm.loadAddon(webLinksAddon);
    xterm.loadAddon(searchAddon);

    xterm.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = xterm;
    fitAddonRef.current = fitAddon;

    // Message de bienvenue
    xterm.writeln('\x1b[32mWelcome to Warp Clone Terminal!\x1b[0m');
    xterm.writeln('Type "help" to see available commands.\r\n');
    
    const writePrompt = () => {
      const pathDisplay = currentPath.replace('/home/michael', '~');
      xterm.write(`\x1b[36mmichael@warp-clone\x1b[0m:\x1b[34m${pathDisplay}\x1b[0m$ `);
    };
    
    writePrompt();

    // Gestion des entrées utilisateur
    let inputBuffer = '';
    
    xterm.onData((data) => {
      // Gestion des touches spéciales
      if (data === '\r') { // Entrée
        xterm.write('\r\n');
        
        if (inputBuffer.trim()) {
          onCommand?.(inputBuffer.trim());
          const output = simulateCommand(inputBuffer.trim());
          
          if (output) {
            // Ne plus traiter la séquence d'effacement
            const lines = output.split('\n');
            lines.forEach(line => {
              if (line) xterm.writeln(line);
            });
          }
          
          onOutput?.(output);
          setCurrentCommand(inputBuffer.trim());
        }
        
        inputBuffer = '';
        writePrompt();
      } else if (data === '\x7f' || data === '\b') { // Backspace
        if (inputBuffer.length > 0) {
          inputBuffer = inputBuffer.slice(0, -1);
          xterm.write('\b \b');
        }
      } else if (data === '\x03') { // Ctrl+C
        xterm.write('^C\r\n');
        inputBuffer = '';
        writePrompt();
      } else if (data >= ' ' && data <= '~') { // Caractères imprimables
        inputBuffer += data;
        xterm.write(data);
      }
    });

    // Redimensionnement automatique
    const handleResize = () => {
      if (fitAddon) {
        fitAddon.fit();
      }
    };

    window.addEventListener('resize', handleResize);
    
    // Focus automatique
    xterm.focus();

    return () => {
      window.removeEventListener('resize', handleResize);
      xterm.dispose();
    };
  }, [onCommand, onOutput, currentPath, createdFiles]);

  const executeCommand = (command: string) => {
    if (xtermRef.current) {
      // Simuler l'exécution d'une commande depuis l'extérieur
      xtermRef.current.write('\r\n');
      const output = simulateCommand(command);
      
      if (output) {
        // Ne plus traiter la séquence d'effacement
        const lines = output.split('\n');
        lines.forEach(line => {
          if (line) xtermRef.current?.writeln(line);
        });
      }
      
      onCommand?.(command);
      onOutput?.(output);
      
      // Afficher le prompt après l'exécution
      const pathDisplay = currentPath.replace('/home/michael', '~');
      xtermRef.current.write(`\x1b[36mmichael@warp-clone\x1b[0m:\x1b[34m${pathDisplay}\x1b[0m$ `);
    }
  };

  const clear = () => {
    if (xtermRef.current) {
      // Ne plus effacer le terminal, juste afficher un message
      xtermRef.current.writeln('\x1b[33mClear command disabled - terminal history preserved\x1b[0m');
      const pathDisplay = currentPath.replace('/home/michael', '~');
      xtermRef.current.write(`\x1b[36mmichael@warp-clone\x1b[0m:\x1b[34m${pathDisplay}\x1b[0m$ `);
    }
  };

  const focus = () => {
    if (xtermRef.current) {
      xtermRef.current.focus();
    }
  };

  // Exposer les méthodes via ref
  useImperativeHandle(ref, () => ({
    executeCommand,
    clear,
    focus
  }), [executeCommand, clear, focus]);

  return (
    <div className={`terminal-container ${className}`} data-testid="terminal-container">
      <div
        ref={terminalRef}
        className="w-full h-full bg-[#0f0f23]"
        style={{ minHeight: '400px' }}
        data-testid="terminal-div"
      />
    </div>
  );
});

Terminal.displayName = 'Terminal';

export default Terminal;
