#!/bin/bash

# 🛑 Warp Clone - Script d'arrêt
# Agent TDD Autonome & Terminal IA
# =================================

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

LOG_DIR="logs"

print_header() {
    echo ""
    echo -e "${PURPLE}================================${NC}"
    echo -e "${CYAN}🛑 $1${NC}"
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

# Fonction pour arrêter les processus
stop_processes() {
    print_header "Arrêt des processus Warp Clone"
    
    local processes_stopped=0
    
    # Arrêter le frontend
    if [ -f "$LOG_DIR/frontend.pid" ]; then
        FRONTEND_PID=$(cat "$LOG_DIR/frontend.pid" 2>/dev/null)
        if [ -n "$FRONTEND_PID" ] && kill -0 $FRONTEND_PID 2>/dev/null; then
            print_info "Arrêt de l'application frontend (PID: $FRONTEND_PID)..."
            kill $FRONTEND_PID
            sleep 2
            
            # Vérifier si le processus s'est bien arrêté
            if ! kill -0 $FRONTEND_PID 2>/dev/null; then
                print_success "Application frontend arrêtée"
                processes_stopped=$((processes_stopped + 1))
            else
                print_warning "Arrêt forcé de l'application frontend..."
                kill -9 $FRONTEND_PID 2>/dev/null
                processes_stopped=$((processes_stopped + 1))
            fi
        fi
        rm -f "$LOG_DIR/frontend.pid"
    fi
    
    # Arrêter le serveur terminal
    if [ -f "$LOG_DIR/terminal-server.pid" ]; then
        TERMINAL_PID=$(cat "$LOG_DIR/terminal-server.pid" 2>/dev/null)
        if [ -n "$TERMINAL_PID" ] && kill -0 $TERMINAL_PID 2>/dev/null; then
            print_info "Arrêt du serveur terminal (PID: $TERMINAL_PID)..."
            kill $TERMINAL_PID
            sleep 2
            
            # Vérifier si le processus s'est bien arrêté
            if ! kill -0 $TERMINAL_PID 2>/dev/null; then
                print_success "Serveur terminal arrêté"
                processes_stopped=$((processes_stopped + 1))
            else
                print_warning "Arrêt forcé du serveur terminal..."
                kill -9 $TERMINAL_PID 2>/dev/null
                processes_stopped=$((processes_stopped + 1))
            fi
        fi
        rm -f "$LOG_DIR/terminal-server.pid"
    fi
    
    # Rechercher d'autres processus potentiels
    print_info "Recherche d'autres processus liés..."
    
    # Arrêter les processus Next.js
    NEXTJS_PIDS=$(pgrep -f "next-server" 2>/dev/null || true)
    if [ -n "$NEXTJS_PIDS" ]; then
        print_info "Arrêt des processus Next.js..."
        echo "$NEXTJS_PIDS" | xargs -r kill 2>/dev/null || true
        sleep 1
        processes_stopped=$((processes_stopped + $(echo "$NEXTJS_PIDS" | wc -w)))
    fi
    
    # Arrêter les processus Node.js sur les ports 3000 et 8080
    NODE_PIDS=$(lsof -ti:3000,8080 2>/dev/null || true)
    if [ -n "$NODE_PIDS" ]; then
        print_info "Arrêt des processus sur les ports 3000 et 8080..."
        echo "$NODE_PIDS" | xargs -r kill 2>/dev/null || true
        sleep 1
        processes_stopped=$((processes_stopped + $(echo "$NODE_PIDS" | wc -w)))
    fi
    
    if [ $processes_stopped -eq 0 ]; then
        print_warning "Aucun processus Warp Clone en cours d'exécution trouvé"
    else
        print_success "$processes_stopped processus arrêtés"
    fi
}

# Fonction pour nettoyer les fichiers temporaires
cleanup_temp_files() {
    print_header "Nettoyage des fichiers temporaires"
    
    # Nettoyer les fichiers PID restants
    if [ -d "$LOG_DIR" ]; then
        find "$LOG_DIR" -name "*.pid" -delete 2>/dev/null || true
        print_info "Fichiers PID supprimés"
    fi
    
    # Nettoyer les fichiers de socket temporaires
    find /tmp -name "*warp-clone*" -type s -delete 2>/dev/null || true
    
    print_success "Nettoyage terminé"
}

# Fonction pour afficher le status
show_status() {
    print_header "Statut des processus"
    
    # Vérifier les ports
    if lsof -ti:3000 >/dev/null 2>&1; then
        print_warning "Port 3000 toujours occupé"
    else
        print_success "Port 3000 libre"
    fi
    
    if lsof -ti:8080 >/dev/null 2>&1; then
        print_warning "Port 8080 toujours occupé"
    else
        print_success "Port 8080 libre"
    fi
    
    # Vérifier les processus Node.js
    ACTIVE_NODE=$(pgrep -f "node.*warp\|next-server" 2>/dev/null | wc -l)
    if [ "$ACTIVE_NODE" -gt 0 ]; then
        print_warning "$ACTIVE_NODE processus Node.js actifs liés au projet"
    else
        print_success "Aucun processus Node.js actif lié au projet"
    fi
}

# Fonction principale
main() {
    stop_processes
    cleanup_temp_files
    show_status
    
    echo ""
    echo -e "${GREEN}🎉 Arrêt terminé!${NC}"
    echo ""
    echo -e "${CYAN}Vous pouvez redémarrer avec:${NC}"
    echo -e "${YELLOW}  ./start.sh${NC}"
    echo ""
}

# Options de ligne de commande
case "${1:-}" in
    --help|-h)
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Afficher cette aide"
        echo "  --force        Arrêt forcé de tous les processus"
        echo "  --status       Afficher seulement le statut"
        echo ""
        echo "Exemples:"
        echo "  $0             Arrêt normal"
        echo "  $0 --force     Arrêt forcé"
        echo "  $0 --status    Vérifier le statut"
        exit 0
        ;;
    --force)
        print_header "Arrêt forcé de tous les processus"
        
        # Arrêt forcé de tous les processus Node.js liés
        pkill -f "next-server" 2>/dev/null || true
        pkill -f "websocket-terminal" 2>/dev/null || true
        
        # Libérer les ports
        lsof -ti:3000,8080 | xargs -r kill -9 2>/dev/null || true
        
        cleanup_temp_files
        show_status
        print_success "Arrêt forcé terminé"
        ;;
    --status)
        show_status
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
