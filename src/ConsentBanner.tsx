import { t } from './lib/i18n'

/** Banner LGPD: Recusar e Aceitar com o mesmo peso. Só aparece quando há espaço de anúncio. */
export function ConsentBanner({ onChoose }: { onChoose: (v: 'accept' | 'reject') => void }) {
  return (
    <div className="consent" role="dialog" aria-live="polite" aria-labelledby="consent-h">
      <p id="consent-h">
        <strong>{t('Anúncios e cookies', 'Ads and cookies')}</strong>{' '}
        {t('O app é grátis e pode mostrar anúncios. Se você aceitar, a rede de anúncios pode usar cookies. Recusar não muda nada no app.', 'The app is free and may show ads. If you accept, the ad network may use cookies. Declining changes nothing in the app.')}{' '}
        <a href="/privacidade">{t('Política de privacidade', 'Privacy policy')}</a>
      </p>
      <div className="consent-actions">
        <button className="consent-btn" onClick={() => onChoose('reject')}>{t('Recusar', 'Decline')}</button>
        <button className="consent-btn" onClick={() => onChoose('accept')}>{t('Aceitar', 'Accept')}</button>
      </div>
    </div>
  )
}
