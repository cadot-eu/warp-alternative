#!/bin/bash

# 🚀 Warp Clone - Script de lancement
# Agent TDD Autonome & Terminal IA
# =================================

set -e  # Arrêter en cas d'erreur

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="Warp Clone"
FRONTEND_PORT=3000
SERVER_PORT=8080
LOG_DIR="logs"

# Fonction pour afficher les messages avec style
print_header() {
    echo ""
    echo -e "${PURPLE}================================${NC}"
    echo -e "${CYAN}🤖 $1${NC}"
    echo -e "${PURPLE}================================${NC}"
    echo ""
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Fonction pour vérifier les prérequis
check_prerequisites() {
    print_header "Vérification des prérequis"
    
    # Vérifier Node.js
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_success "Node.js installé: $NODE_VERSION"
    else
        print_error "Node.js n'est pas installé!"
        print_info "Installez Node.js 18+ depuis https://nodejs.org/"
        exit 1
    fi
    
    # Vérifier npm
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_success "npm installé: $NPM_VERSION"
    else
        print_error "npm n'est pas installé!"
        exit 1
    fi
    
    # Vérifier que nous sommes dans le bon répertoire
    if [ ! -f "package.json" ]; then
        print_error "Fichier package.json non trouvé!"
        print_info "Veuillez exécuter ce script depuis la racine du projet"
        exit 1
    fi
    
    print_success "Tous les prérequis sont satisfaits"
}

# Fonction pour installer les dépendances
install_dependencies() {
    print_header "Installation des dépendances"
    
    # Vérifier si node_modules existe
    if [ ! -d "node_modules" ]; then
        print_info "Installation des dépendances du frontend..."
        npm install
        if [ $? -eq 0 ]; then
            print_success "Dépendances frontend installées"
        else
            print_error "Échec de l'installation des dépendances"
            exit 1
        fi
    else
        print_info "Vérification des dépendances..."
        npm ci --prefer-offline
        if [ $? -eq 0 ]; then
            print_success "Dépendances vérifiées"
        else
            print_warning "Erreur détectée, tentative de correction..."
            print_info "Nettoyage du cache npm..."
            npm cache clean --force
            print_info "Suppression de node_modules et réinstallation..."
            rm -rf node_modules package-lock.json
            npm install
            
            if [ $? -eq 0 ]; then
                print_success "Dépendances réinstallées avec succès"
            else
                print_error "Échec critique de l'installation des dépendances"
                exit 1
            fi
        fi
    fi
    
    # Installer les dépendances du serveur terminal
    if [ -d "server" ]; then
        print_info "Installation des dépendances du serveur terminal..."
        cd server
        if [ ! -d "node_modules" ]; then
            npm install
        else
            npm ci --prefer-offline
        fi
        cd ..
        print_success "Dépendances serveur installées"
    fi
}

# Fonction pour vérifier la configuration
check_config() {
    print_header "Vérification de la configuration"
    
    # Vérifier le fichier .env.local
    if [ ! -f ".env.local" ]; then
        print_warning "Fichier .env.local non trouvé"
        
        if [ -f ".env.example" ]; then
            print_info "Copie de .env.example vers .env.local..."
            cp .env.example .env.local
            print_success "Fichier .env.local créé"
            print_warning "⚠️  N'oubliez pas de configurer vos clés API dans .env.local"
        else
            print_warning "Créez un fichier .env.local avec vos clés API"
        fi
    else
        print_success "Fichier .env.local trouvé"
    fi
    
    # Créer le dossier logs
    if [ ! -d "$LOG_DIR" ]; then
        mkdir -p "$LOG_DIR"
        print_info "Dossier logs créé"
    fi
}

# Fonction pour démarrer le serveur terminal
start_terminal_server() {
    print_header "Démarrage du serveur terminal"
    
    if [ -d "server" ] && [ -f "server/websocket-terminal.js" ]; then
        print_info "Lancement du serveur WebSocket terminal sur le port $SERVER_PORT..."
        
        # Démarrer le serveur en arrière-plan
        cd server
        nohup node websocket-terminal.js > "../$LOG_DIR/terminal-server.log" 2>&1 &
        TERMINAL_PID=$!
        echo $TERMINAL_PID > "../$LOG_DIR/terminal-server.pid"
        cd ..
        
        sleep 2
        
        # Vérifier que le serveur démarre correctement
        if kill -0 $TERMINAL_PID 2>/dev/null; then
            print_success "Serveur terminal démarré (PID: $TERMINAL_PID)"
        else
            print_error "Échec du démarrage du serveur terminal"
            return 1
        fi
    else
        print_warning "Serveur terminal non trouvé, fonctionnalité limitée"
    fi
}

# Fonction pour démarrer l'application frontend
start_frontend() {
    print_header "Démarrage de l'application frontend"
    
    print_info "Lancement de Next.js sur le port $FRONTEND_PORT..."
    
    # Démarrer Next.js en arrière-plan
    nohup npm run dev > "$LOG_DIR/frontend.log" 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > "$LOG_DIR/frontend.pid"
    
    print_info "Attente du démarrage de l'application..."
    sleep 5
    
    # Vérifier que l'application démarre
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        print_success "Application frontend démarrée (PID: $FRONTEND_PID)"
    else
        print_error "Échec du démarrage de l'application frontend"
        return 1
    fi
}

# Fonction pour afficher les informations de lancement
show_launch_info() {
    print_header "🎉 Application démarrée avec succès!"
    
    echo -e "${GREEN}📱 Application web:${NC} http://localhost:$FRONTEND_PORT"
    if [ -f "$LOG_DIR/terminal-server.pid" ]; then
        echo -e "${GREEN}🖥️  Serveur terminal:${NC} WebSocket sur le port $SERVER_PORT"
    fi
    echo ""
    echo -e "${CYAN}🧠 Fonctionnalités disponibles:${NC}"
    echo "   • Terminal intégré avec IA"
    echo "   • Agent TDD autonome"
    echo "   • Chat IA avec DeepSeek"
    echo "   • Système RAG et mémoire"
    echo "   • Intégration Linear MCP"
    echo ""
    echo -e "${YELLOW}📋 Logs disponibles:${NC}"
    echo "   • Frontend: $LOG_DIR/frontend.log"
    if [ -f "$LOG_DIR/terminal-server.pid" ]; then
        echo "   • Terminal: $LOG_DIR/terminal-server.log"
    fi
    echo ""
    echo -e "${PURPLE}🛠️  Commandes utiles:${NC}"
    echo "   • Arrêter: ./stop.sh"
    echo "   • Tests: npm test"
    echo "   • Build: npm run build"
    echo "   • Logs: tail -f $LOG_DIR/frontend.log"
    echo ""
    echo -e "${CYAN}⌨️  Utilisez Ctrl+C pour voir les logs en temps réel${NC}"
}

# Fonction pour suivre les logs
follow_logs() {
    print_header "📋 Logs en temps réel"
    print_info "Appuyez sur Ctrl+C pour arrêter le suivi des logs"
    echo ""
    
    # Suivre les logs du frontend principalement
    if [ -f "$LOG_DIR/frontend.log" ]; then
        tail -f "$LOG_DIR/frontend.log"
    else
        print_warning "Aucun fichier de log trouvé"
        sleep infinity
    fi
}

# Fonction pour nettoyer en cas d'arrêt
cleanup() {
    print_header "🧹 Nettoyage en cours..."
    
    # Arrêter les processus si les PIDs existent
    if [ -f "$LOG_DIR/frontend.pid" ]; then
        FRONTEND_PID=$(cat "$LOG_DIR/frontend.pid")
        if kill -0 $FRONTEND_PID 2>/dev/null; then
            print_info "Arrêt de l'application frontend..."
            kill $FRONTEND_PID
        fi
        rm -f "$LOG_DIR/frontend.pid"
    fi
    
    if [ -f "$LOG_DIR/terminal-server.pid" ]; then
        TERMINAL_PID=$(cat "$LOG_DIR/terminal-server.pid")
        if kill -0 $TERMINAL_PID 2>/dev/null; then
            print_info "Arrêt du serveur terminal..."
            kill $TERMINAL_PID
        fi
        rm -f "$LOG_DIR/terminal-server.pid"
    fi
    
    print_success "Nettoyage terminé"
    exit 0
}

# Fonction principale
main() {
    # Capture Ctrl+C pour nettoyer proprement
    trap cleanup SIGINT SIGTERM
    
    print_header "$PROJECT_NAME - Démarrage"
    
    # Vérifications et installations
    check_prerequisites
    install_dependencies
    check_config
    
    # Démarrage des services
    start_terminal_server
    start_frontend
    
    # Informations de lancement
    show_launch_info
    
    # Suivre les logs
    follow_logs
}

# Options de ligne de commande
case "${1:-}" in
    --help|-h)
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Afficher cette aide"
        echo "  --check        Vérifier seulement les prérequis"
        echo "  --install      Installer seulement les dépendances"
        echo "  --no-server    Démarrer sans le serveur terminal"
        echo ""
        echo "Exemples:"
        echo "  $0             Démarrage complet"
        echo "  $0 --check     Vérifier les prérequis"
        echo "  $0 --install   Installer les dépendances"
        exit 0
        ;;
    --check)
        check_prerequisites
        exit 0
        ;;
    --install)
        check_prerequisites
        install_dependencies
        exit 0
        ;;
    --no-server)
        check_prerequisites
        install_dependencies
        check_config
        start_frontend
        show_launch_info
        follow_logs
        ;;
    "")
        main
        ;;
    *)
        print_error "Option inconnue: $1"
        print_info "Utilisez --help pour voir les options disponibles"
        exit 1
        ;;
esac
