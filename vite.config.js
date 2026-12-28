import { resolve } from 'node:path';
const page = p => resolve(import.meta.dirname, p);
export default { base: './', build: { target: 'es2022', rollupOptions: { input: { home: page('index.html'), proposta: page('solicitar-proposta/index.html') } } }, server: { port: 5199, strictPort: true } };
