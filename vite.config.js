import { defineConfig, loadEnv } from 'vite';
import assistant from './api/assistant.js';
export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  plugins: [{name:'podsync-assistant', configureServer(server) {
    server.middlewares.use('/api/assistant', (req,res) => { void assistant(req,res,env); });
  }, configurePreviewServer(server) {
    server.middlewares.use('/api/assistant', (req,res) => { void assistant(req,res,env); });
  }}],
  server: { host:'127.0.0.1', port:Number(process.env.PORT) || 5173, strictPort:true },
  preview: { host:'127.0.0.1', port:Number(process.env.PORT) || 5173 },
  build: {
    rolldownOptions: {
      onwarn(warning, defaultHandler) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('framer-motion')) return;
        defaultHandler(warning);
      }
    }
  }
  };
});
