const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Running postinstall script...');

try {
    // 1. Run patch-package
    console.log('Applying patches...');
    execSync('npx patch-package', { stdio: 'inherit' });

    // 2. Clone OpenCL headers for llama.rn (Module logic)
    const openclPath = path.join('node_modules', 'llama.rn', 'third_party', 'OpenCL-Headers');
    const thirdPartyPath = path.join('node_modules', 'llama.rn', 'third_party');

    if (!fs.existsSync(openclPath)) {
        console.log('Cloning OpenCL headers for llama.rn...');
        if (!fs.existsSync(thirdPartyPath)) {
            fs.mkdirSync(thirdPartyPath, { recursive: true });
        }
        execSync('git clone --depth 1 https://github.com/KhronosGroup/OpenCL-Headers.git "' + openclPath + '"', { stdio: 'inherit' });
        console.log('OpenCL headers cloned successfully.');
    } else {
        console.log('OpenCL headers already present.');
    }

} catch (error) {
    console.error('Postinstall error:', error.message);
    process.exit(1);
}
