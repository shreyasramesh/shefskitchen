import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function copyRecipesPlugin() {
  return {
    name: 'copy-recipes-json',
    buildStart() {
      const src = path.resolve(__dirname, 'recipes/recipes.json');
      const destDir = path.resolve(__dirname, 'public/recipes');
      if (fs.existsSync(src)) {
        fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(src, path.join(destDir, 'recipes.json'));
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), copyRecipesPlugin()],
});
