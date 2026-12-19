import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist', { recursive:true });
for (const file of ['index.html','reference.css','styles.css','app.js','engine.js','seed.js']) await copyFile(file, 'dist/' + file);
console.log('Static production build written to dist/');
