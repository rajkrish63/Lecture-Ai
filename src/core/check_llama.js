const fs = require('fs');
const path = 'c:\\dev\\LocalAi\\LocalAi\\node_modules\\llama.rn\\lib\\typescript\\src\\index.d.ts';

try {
  if (fs.existsSync(path)) {
    const code = fs.readFileSync(path, 'utf-8');
    if (code.includes('embedding') || code.includes('Embedding')) {
       console.log('Embedding functions FOUND inside llama.rn Types!');
       // Print lines containing 'embedding'
       const lines = code.split('\n');
       lines.forEach((line, i) => {
          if (line.includes('embedding') || line.includes('Embedding')) {
             console.log(`\${i+1}: \${line}`);
          }
       });
    } else {
       console.log('Embedding functions NOT found inside typing declarations.');
    }
  } else {
    // Try other paths like just lib
    console.log('Path not found:', path);
  }
} catch (e) {
  console.error('Error:', e.message);
}
