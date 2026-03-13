#!/usr/bin/env node

/**
 * Script de verificación de variables de entorno
 * Ejecutar con: node scripts/check-env.js
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verificando configuración de Prime Meals...\n');

// Verificar que existe .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (!fs.existsSync(envPath)) {
  console.error('❌ Error: No se encontró el archivo .env.local');
  console.log('   Ejecuta: cp .env.local.example .env.local');
  process.exit(1);
}

console.log('✅ Archivo .env.local encontrado\n');

// Leer variables de entorno
require('dotenv').config({ path: envPath });

const requiredVars = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'NEXTAUTH_URL',
  'NEXTAUTH_SECRET'
];

let allValid = true;

console.log('Verificando variables de entorno:\n');

requiredVars.forEach(varName => {
  const value = process.env[varName];

  if (!value || value.includes('your_') || value.includes('tu_')) {
    console.error(`❌ ${varName}: No configurado o usando valor de ejemplo`);
    allValid = false;
  } else {
    // Mostrar solo primeros y últimos caracteres
    const masked = value.length > 10
      ? `${value.substring(0, 5)}...${value.substring(value.length - 5)}`
      : '***';
    console.log(`✅ ${varName}: ${masked}`);
  }
});

console.log('\nVariables opcionales:\n');
const spreadsheetName = process.env.SPREADSHEET_NAME || 'PrimeMeals (default)';
console.log(`ℹ️  SPREADSHEET_NAME: ${spreadsheetName}`);

console.log('\n' + '='.repeat(50) + '\n');

if (allValid) {
  console.log('✅ ¡Configuración completa!');
  console.log('   Puedes ejecutar: npm run dev\n');
} else {
  console.log('❌ Configuración incompleta');
  console.log('   Por favor, edita .env.local con tus credenciales');
  console.log('   Consulta SETUP.md para instrucciones\n');
  process.exit(1);
}

// Verificar estructura de directorios
console.log('Verificando estructura del proyecto:\n');

const requiredDirs = [
  'app/api/auth/[...nextauth]',
  'app/api/meals',
  'app/api/profile',
  'app/api/checkups',
  'components/meals',
  'components/profile',
  'components/checkups',
  'lib/google',
  'types'
];

requiredDirs.forEach(dir => {
  const dirPath = path.join(__dirname, '..', dir);
  if (fs.existsSync(dirPath)) {
    console.log(`✅ ${dir}`);
  } else {
    console.log(`❌ ${dir} - No encontrado`);
    allValid = false;
  }
});

console.log('\n' + '='.repeat(50) + '\n');

if (allValid) {
  console.log('🎉 Todo listo para empezar!\n');
  console.log('Próximos pasos:');
  console.log('1. npm run dev');
  console.log('2. Abre http://localhost:3000');
  console.log('3. Inicia sesión con Google\n');
} else {
  console.log('⚠️  Hay problemas con la estructura del proyecto\n');
}
