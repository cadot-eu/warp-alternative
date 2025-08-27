#!/bin/bash

# 🧪 Warp Clone - Script de test rapide
# Agent TDD Autonome & Terminal IA
# ====================================

set -e

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

print_header() {
    echo ""
    echo -e "${PURPLE}================================${NC}"
    echo -e "${CYAN}🧪 $1${NC}"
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

# Tests de compilation TypeScript
test_typescript_compilation() {
    print_header "Tests de compilation TypeScript"
    
    if command -v npx &> /dev/null; then
        print_info "Vérification de la compilation TypeScript..."
        
        if npx tsc --noEmit 2>/dev/null; then
            print_success "Compilation TypeScript réussie"
            return 0
        else
            print_error "Erreurs de compilation TypeScript détectées"
            print_info "Détails des erreurs:"
            npx tsc --noEmit 2>&1 | head -20
            return 1
        fi
    else
        print_warning "TypeScript compiler non disponible"
        return 1
    fi
}

# Tests de linting
test_linting() {
    print_header "Tests de linting"
    
    if command -v npx &> /dev/null && [ -f "package.json" ]; then
        if grep -q "eslint" package.json; then
            print_info "Vérification du linting..."
            
            if npx eslint . --ext .ts,.tsx --max-warnings 0 2>/dev/null; then
                print_success "Linting réussi"
                return 0
            else
                print_warning "Avertissements de linting détectés"
                npx eslint . --ext .ts,.tsx 2>&1 | head -20 || true
                return 1
            fi
        else
            print_warning "ESLint non configuré"
            return 1
        fi
    else
        print_warning "npm ou package.json non disponible"
        return 1
    fi
}

# Tests des dépendances
test_dependencies() {
    print_header "Tests des dépendances"
    
    if [ -f "package.json" ]; then
        print_info "Vérification des dépendances..."
        
        # Vérifier que node_modules existe
        if [ ! -d "node_modules" ]; then
            print_warning "node_modules manquant, installation..."
            npm install
        fi
        
        # Vérifier les dépendances critiques
        local critical_deps=("react" "next" "@ai-sdk/openai" "tailwindcss")
        local missing_deps=0
        
        for dep in "${critical_deps[@]}"; do
            if [ -d "node_modules/$dep" ]; then
                print_success "Dépendance trouvée: $dep"
            else
                print_error "Dépendance manquante: $dep"
                missing_deps=$((missing_deps + 1))
            fi
        done
        
        if [ $missing_deps -eq 0 ]; then
            print_success "Toutes les dépendances critiques sont présentes"
            return 0
        else
            print_error "$missing_deps dépendances critiques manquantes"
            return 1
        fi
    else
        print_error "package.json non trouvé"
        return 1
    fi
}

# Tests de build
test_build() {
    print_header "Test de build"
    
    if command -v npm &> /dev/null && [ -f "package.json" ]; then
        print_info "Test de build Next.js..."
        
        # Test rapide de build (dry-run)
        if timeout 30s npm run build 2>/dev/null; then
            print_success "Build Next.js réussi"
            return 0
        else
            print_error "Échec du build Next.js"
            print_info "Vérification des erreurs de build:"
            npm run build 2>&1 | tail -20 || true
            return 1
        fi
    else
        print_warning "npm ou package.json non disponible pour le build"
        return 1
    fi
}

# Tests unitaires
test_unit_tests() {
    print_header "Tests unitaires"
    
    if command -v npm &> /dev/null && [ -f "package.json" ]; then
        if grep -q "test" package.json; then
            print_info "Exécution des tests unitaires..."
            
            # Exécuter les tests TDD Agent spécifiquement
            if [ -f "src/__tests__/tdd-agent-simple.test.ts" ]; then
                if npx jest src/__tests__/tdd-agent-simple.test.ts --passWithNoTests 2>/dev/null; then
                    print_success "Tests unitaires TDD Agent réussis"
                    return 0
                else
                    print_error "Échec des tests unitaires TDD Agent"
                    print_info "Détails des erreurs:"
                    npx jest src/__tests__/tdd-agent-simple.test.ts --verbose 2>&1 | tail -15 || true
                    return 1
                fi
            else
                print_warning "Tests TDD Agent non trouvés"
                return 1
            fi
        else
            print_warning "Script de test non configuré"
            return 1
        fi
    else
        print_warning "npm ou package.json non disponible"
        return 1
    fi
}

# Tests de structure de projet
test_project_structure() {
    print_header "Tests de structure de projet"
    
    local required_files=(
        "package.json"
        "next.config.js"
        "tailwind.config.ts"
        "tsconfig.json"
        "src/app/page.tsx"
        "src/lib/tdd-agent/types.ts"
        "src/lib/tdd-agent/autonomous-tdd-agent.ts"
        "src/components/TDDAgentInterface.tsx"
    )
    
    local missing_files=0
    
    for file in "${required_files[@]}"; do
        if [ -f "$file" ]; then
            print_success "Fichier trouvé: $file"
        else
            print_error "Fichier manquant: $file"
            missing_files=$((missing_files + 1))
        fi
    done
    
    if [ $missing_files -eq 0 ]; then
        print_success "Structure de projet complète"
        return 0
    else
        print_error "$missing_files fichiers requis manquants"
        return 1
    fi
}

# Fonction principale de test
run_all_tests() {
    print_header "🚀 Warp Clone - Suite de tests rapides"
    
    local total_tests=0
    local passed_tests=0
    
    # Test 1: Structure de projet
    total_tests=$((total_tests + 1))
    if test_project_structure; then
        passed_tests=$((passed_tests + 1))
    fi
    
    # Test 2: Dépendances
    total_tests=$((total_tests + 1))
    if test_dependencies; then
        passed_tests=$((passed_tests + 1))
    fi
    
    # Test 3: Compilation TypeScript
    total_tests=$((total_tests + 1))
    if test_typescript_compilation; then
        passed_tests=$((passed_tests + 1))
    fi
    
    # Test 4: Linting (optionnel)
    total_tests=$((total_tests + 1))
    if test_linting; then
        passed_tests=$((passed_tests + 1))
    fi
    
    # Test 5: Tests unitaires (optionnel)
    total_tests=$((total_tests + 1))
    if test_unit_tests; then
        passed_tests=$((passed_tests + 1))
    fi
    
    # Test 6: Build (optionnel pour test rapide)
    if [ "${1:-}" = "--full" ]; then
        total_tests=$((total_tests + 1))
        if test_build; then
            passed_tests=$((passed_tests + 1))
        fi
    fi
    
    # Résultats finaux
    print_header "📊 Résultats des tests"
    
    if [ $passed_tests -eq $total_tests ]; then
        print_success "Tous les tests réussis! ($passed_tests/$total_tests)"
        echo ""
        echo -e "${GREEN}🎉 Le projet est prêt à être lancé!${NC}"
        echo -e "${CYAN}Utilisez: ./start.sh${NC}"
        return 0
    else
        print_warning "$passed_tests/$total_tests tests réussis"
        
        if [ $passed_tests -ge 3 ]; then
            echo ""
            echo -e "${YELLOW}⚠️  Le projet devrait fonctionner mais avec des avertissements${NC}"
            echo -e "${CYAN}Vous pouvez essayer: ./start.sh${NC}"
            return 1
        else
            echo ""
            echo -e "${RED}❌ Trop d'erreurs détectées, vérifiez la configuration${NC}"
            return 1
        fi
    fi
}

# Options de ligne de commande
case "${1:-}" in
    --help|-h)
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Afficher cette aide"
        echo "  --full         Tests complets avec build"
        echo "  --structure    Tester seulement la structure"
        echo "  --deps         Tester seulement les dépendances"
        echo "  --compile      Tester seulement la compilation"
        echo ""
        echo "Exemples:"
        echo "  $0             Tests rapides"
        echo "  $0 --full      Tests complets"
        exit 0
        ;;
    --structure)
        test_project_structure
        ;;
    --deps)
        test_dependencies
        ;;
    --compile)
        test_typescript_compilation
        ;;
    --full)
        run_all_tests --full
        ;;
    "")
        run_all_tests
        ;;
    *)
        print_error "Option inconnue: $1"
        print_info "Utilisez --help pour voir les options disponibles"
        exit 1
        ;;
esac
