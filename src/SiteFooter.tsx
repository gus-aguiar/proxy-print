import { t } from './lib/i18n'
import { SUPPORT_ON } from './lib/support'

/** Rodapé padrão (app e páginas): aviso não oficial, links e créditos. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
        <div className="notice" role="note">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
          <p><strong>{t('Proxy não oficial, para uso pessoal.', 'Unofficial proxy, for personal use.')}</strong> {t('Serve para testar decks e jogar com os amigos. Não venda, não troque e não misture com cartas originais em eventos oficiais.', 'For testing decks and playing with friends. Do not sell, trade or mix them with real cards at official events.')}</p>
        </div>
        <nav className="footer-links" aria-label={t('Links do rodapé', 'Footer links')}>
          <a href="/imprimir-em-casa">{t('Imprimir em casa: papel, corte e sleeve', 'Printing at home (Portuguese)')}</a>
          <a href="/novidades">{t('Novidades', "What's new")}</a>
          <a href="/privacidade">{t('Privacidade', 'Privacy')}</a>
          {SUPPORT_ON && <a href="/apoiar" target="_blank" rel="noopener noreferrer">{t('Apoiar (grátis para sempre)', 'Support (free forever)')}</a>}
        </nav>
        <p className="legal">Magic: The Gathering © Wizards of the Coast. {t('Não afiliado à Wizards of the Coast nem à Scryfall. Dados e imagens da', 'Not affiliated with Wizards of the Coast or Scryfall. Data and images from')} <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>{t(', guardados em cache no seu navegador. As cartas do exemplo são fictícias.', ', cached in your browser. The sample cards are made up.')} <a href="/privacidade">{t('Privacidade', 'Privacy')}</a></p>
      </footer>
  )
}
