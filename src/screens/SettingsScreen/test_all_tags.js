const fs = require('fs');
const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';

const content = fs.readFileSync(path, 'utf-8');
const lines = content.split('\n');

const regex = /<\/?([a-zA-Z0-9\.]+)[^>]*>/g;
const stack = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  let m;
  while ((m = regex.exec(line)) !== null) {
    const full = m[0];
    const name = m[1];
    
    // Ignore comments
    if (full.startsWith('<!--')) continue;
    
    if (full.endsWith('/>')) {
      // Self closing
      continue;
    }
    
    if (full.startsWith('</')) {
      if (stack.length === 0) {
        console.log(`Error on line ${i + 1}: extra closing tag </${name}>`);
        continue;
      }
      const popped = stack.pop();
      if (popped !== name) {
        console.log(`Mismatch on line ${i + 1}: expected </${popped}> but got </${name}>`);
        // Push back to try and recover
        stack.push(popped);
      }
    } else {
      stack.push(name);
    }
  }
}

console.log('Stack left at end:', stack);
if (stack.length > 0) {
  console.log('Error: Unclosed tags remaining');
} else {
  console.log('Success: All tags balanced!');
}
