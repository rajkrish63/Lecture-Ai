const { execSync } = require('child_process');
const fs = require('fs');

const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';

try {
  console.log('Fetching Git HEAD content...');
  const headCode = execSync('git show HEAD:src/screens/SettingsScreen/SettingsScreen.tsx', { cwd: 'c:\\dev\\LocalAi\\LocalAi' }).toString();
  fs.writeFileSync(path.replace('SettingsScreen.tsx', 'backup.txt'), headCode, 'utf-8');
  console.log('Backup written successfully to backup.txt');
} catch (e) {
  console.error('Git show failed:', e.message);
}
