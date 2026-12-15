import { FileText, Plus, Settings as Cog } from 'lucide-react';
import { LANG_SHORT, LANG_LABEL } from '../lib/i18n';
import { go } from '../lib/router';
import { createQuote, updateSettings } from '../lib/store';
import { LANGS, type Lang } from '../lib/types';
import { Button, cx, useT } from './ui';

const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;

export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <button className="brand" onClick={onClick} aria-label="iKhodal Creation — home">
      <img src={asset('brand/mark-white.png')} alt="" className="brand-mark" />
      <span className="brand-text">
        <span className="brand-name">I KHODAL</span>
        <span className="brand-sub">
          <i />
          CREATION
          <i />
        </span>
      </span>
    </button>
  );
}

export function LangSwitch({ dark = true }: { dark?: boolean }) {
  const { lang } = useT();
  return (
    <div className={cx('langsw', dark && 'is-dark')} role="radiogroup" aria-label="Language">
      {LANGS.map((l: Lang) => (
        <button key={l} role="radio" aria-checked={l === lang} title={LANG_LABEL[l]} className={cx(l === lang && 'on')} onClick={() => updateSettings((s) => ({ ...s, uiLang: l }))}>
          {LANG_SHORT[l]}
        </button>
      ))}
    </div>
  );
}

export function Header({ active }: { active: 'home' | 'settings' | 'edit' | 'preview' }) {
  const { t } = useT();
  return (
    <header className="topbar no-print">
      <div className="topbar-in">
        <Brand onClick={() => go('/')} />
        <nav className="topnav">
          <button className={cx('topnav-link', (active === 'home' || active === 'edit' || active === 'preview') && 'on')} onClick={() => go('/')}>
            <FileText size={17} />
            <span>{t('nav.quotes')}</span>
          </button>
          <button className={cx('topnav-link', active === 'settings' && 'on')} onClick={() => go('/settings')}>
            <Cog size={17} />
            <span>{t('nav.settings')}</span>
          </button>
        </nav>
        <div className="topbar-right">
          <LangSwitch />
          <Button
            variant="gold"
            size="sm"
            className="topbar-new"
            icon={<Plus size={17} />}
            onClick={() => {
              const q = createQuote();
              go(`/q/${q.id}`);
            }}
          >
            {t('nav.new')}
          </Button>
        </div>
      </div>
    </header>
  );
}
