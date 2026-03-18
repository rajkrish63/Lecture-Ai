try {
    const { initLlama } = require('llama.rn');
    console.log('initLlama found:', typeof initLlama);
} catch (e) {
    console.error('Failed to load llama.rn:', e);
}
