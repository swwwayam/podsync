import { defineConfig } from 'vite';
export default defineConfig({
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
});
