import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { seoPlugin } from './seo.ts'

// Anúncios: ADS_ON=true no build liga a rede (padrão false: nenhum script de anúncio no bundle em uso).
// ADS_PREVIEW=true mostra o placeholder 'Espaço publicitário' (também ligado no `npm run dev`).
// ADS_CLIENT é o id do publicador (ca-pub-...), só usado com ADS_ON.
export default defineConfig(({ command }) => ({
  plugins: [react(), seoPlugin()],
  define: {
    __ADS_ON__: JSON.stringify(process.env.ADS_ON === 'true'),
    __ADS_PREVIEW__: JSON.stringify(process.env.ADS_PREVIEW === 'true' || command === 'serve'),
    __ADS_CLIENT__: JSON.stringify(process.env.ADS_CLIENT ?? ''),
    // Apoio voluntário: links de pagamento (vazios = botões escondidos). Ver src/lib/support.ts.
    __PIX_LINK__: JSON.stringify(process.env.PIX_LINK ?? ''),
    __KOFI_LINK__: JSON.stringify(process.env.KOFI_LINK ?? ''),
  },
}))
