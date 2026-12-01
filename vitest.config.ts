import { defineConfig } from 'vitest/config'

// bench/ usa a rede real (Scryfall): fica fora do `npm test` e roda com `npm run bench`.
export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
})
