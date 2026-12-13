import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The booklet button is shown only when the file really exists. Checked when the dev server starts and at
// build time (restart `npm run dev` after adding the file).
const BOOKLET_EXISTS = existsSync(new URL('./public/PitchPerfect_Round01_Booklet.pdf', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __BOOKLET_EXISTS__: JSON.stringify(BOOKLET_EXISTS) },
})
