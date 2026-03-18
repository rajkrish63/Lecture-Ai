try {
    const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
    console.log('pdfjsLib loaded successfully triggers flawlessly!');
    console.log('Keys:', Object.keys(pdfjsLib));
} catch (e) {
    console.error('Failed to load pdfjs-dist:', e);
}
