#!/usr/bin/env node

/**
 * Test manuel rapide pour vérifier la détection de couleur
 * Usage: node test-color-manual.js
 */

async function testColorDetection() {
  console.log('🧪 Test de détection de couleur - Agent Warp\n');
  
  try {
    // Import dynamique pour éviter les problèmes de TypeScript
    const path = require('path');
    process.chdir('/home/michael/git/warp-clone');
    
    // Simuler le test sans importer les modules TypeScript
    const testCases = [
      {
        input: "liste moi les fichiers en couleur",
        expected: "ls -la --color=auto",
        description: "Demande explicite de couleur"
      },
      {
        input: "affiche les fichiers en couleur", 
        expected: "ls -la --color=auto",
        description: "Variante avec 'affiche'"
      },
      {
        input: "lister fichiers couleur",
        expected: "ls -la --color=auto", 
        description: "Version courte"
      },
      {
        input: "liste fichiers color",
        expected: "ls -la --color=auto",
        description: "Mot anglais 'color'"
      },
      {
        input: "liste les fichiers",
        expected: "NOT ls -la --color=auto",
        description: "Sans demande de couleur (devrait utiliser autre chose)"
      }
    ];

    console.log('📋 Cas de test préparés:');
    testCases.forEach((testCase, index) => {
      console.log(`   ${index + 1}. "${testCase.input}"`);
      console.log(`      → Attendu: ${testCase.expected}`);
      console.log(`      → ${testCase.description}\n`);
    });

    console.log('✅ Pour tester réellement:');
    console.log('   1. Démarrez votre application Warp');
    console.log('   2. Ouvrez le chat agent');
    console.log('   3. Tapez: "liste moi les fichiers en couleur"');
    console.log('   4. Vérifiez que l\'agent exécute: ls -la --color=auto');
    console.log('   5. Les fichiers doivent s\'afficher en couleur dans le terminal\n');

    console.log('🔍 Test automatique avec Node.js:');
    console.log('   npm test -- color-listing.test.ts\n');

    // Test basique de regex patterns
    console.log('🧩 Test des patterns regex:');
    const patterns = [
      /(liste|lister|affiche|afficher|montre|montrer)/i,
      /(fichiers?|files?)/i,
      /(couleurs?|color)/i
    ];

    testCases.forEach((testCase, index) => {
      const input = testCase.input.toLowerCase();
      const matches = patterns.map(pattern => pattern.test(input));
      const shouldMatchColor = matches[0] && matches[1] && matches[2];
      
      console.log(`   Test ${index + 1}: "${testCase.input}"`);
      console.log(`      Patterns: [${matches.map(m => m ? '✓' : '✗').join(', ')}]`);
      console.log(`      Détection couleur: ${shouldMatchColor ? '✅' : '❌'}`);
      
      if (testCase.expected.includes('ls -la --color=auto') && !shouldMatchColor) {
        console.log(`      ⚠️  ATTENTION: Pattern devrait matcher mais ne matche pas!`);
      }
      console.log('');
    });

  } catch (error) {
    console.error('❌ Erreur lors du test:', error.message);
  }
}

// Exécuter le test
testColorDetection();
