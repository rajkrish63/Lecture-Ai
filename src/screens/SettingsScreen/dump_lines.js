const fs = require('fs');
const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';
const text = fs.readFileSync(path, 'utf-8');
console.log('--- LINE 365-380 ---');
const lines = text.split('\n');
for (let i = 364; i < 379; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
