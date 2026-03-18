const fs = require('fs');
const parser = require('@babel/parser');

const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';
const code = fs.readFileSync(path, 'utf-8');

try {
  parser.parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
  });
  console.log('Babel parse successful! No syntax errors.');
} catch (error) {
  console.error('Babel Parse Error:', error.message);
  console.error('At position:', error.loc);
}
