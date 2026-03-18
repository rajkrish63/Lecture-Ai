const fs = require('fs');
const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';

const content = fs.readFileSync(path, 'utf-8');
const lines = content.split('\n');

let depth = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes('<Card.Content>')) {
    depth++;
    console.log(`[+] Line ${i + 1}: depth=${depth}`);
  }
  if (line.includes('</Card.Content>')) {
    depth--;
    console.log(`[-] Line ${i + 1}: depth=${depth}`);
  }
}

console.log('Final depth:', depth);
if (depth > 0) {
  console.log('Error: Unclosed <Card.Content>');
} else if (depth < 0) {
  console.log('Error: Extra </Card.Content>');
} else {
  console.log('Success: Tags are balanced!');
}
