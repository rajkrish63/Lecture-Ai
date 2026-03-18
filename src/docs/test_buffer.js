try {
    const b = Buffer.from('hello', 'utf8');
    console.log('Buffer is available:', b.toString('base64'));
} catch (e) {
    console.error('Buffer is NOT available triggers:', e);
}
