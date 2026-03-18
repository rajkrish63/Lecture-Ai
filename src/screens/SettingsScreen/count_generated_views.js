const fs = require('fs');

const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';
const lines = fs.readFileSync(path, 'utf-8').split('\n');

let viewDepth = 0;
for (let i = 370; i < 930; i++) {
  const line = lines[i];
  const opens = (line.match(/<View/g) || []).length;
  const closes = (line.match(/<\/View>/g) || []).length;
  viewDepth += opens - closes;
  if (opens > 0 || closes > 0) {
    console.log(`[${i + 1}] View Added: ${opens}, Removed: ${closes}, Total Depth: ${viewDepth} | Text: ${line.trim()}`);
  }
}
console.log('Final View Depth before line 931:', viewDepth);
