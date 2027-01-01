import { type ReactNode, useEffect, useState } from 'react';
import {
  CalendarClock,
  CalendarOff,
  ClipboardList,
  FileStack,
  FileText,
  FolderKanban,
  FolderOpen,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Mail,
  MessageSquarePlus,
  Presentation,
  Receipt,
  Settings,
  Share2,
  Ticket,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';

import i18n from '@/i18n';
import { logout } from '@/providers/authProvider';
import { portalApi, languageLabel, type PortalMe } from '@/lib/portal';
import { NotificationBell } from '@/components/NotificationBell';
import { BrandMark } from '@/components/BrandMark';
import { Footer } from '@/components/Footer';
import { ImpersonationBanner } from '@/components/ImpersonationBanner';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FeedbackWidget, openFeedback } from '@/components/feedback/FeedbackWidget';

/**
 * Portal chrome: a slim header + the full wireframe navigation, with only the
 * features enabled for this workspace clickable and the rest shown as
 * "demnächst" (see docs/RECONCILIATION.md — full nav, locked items driven by
 * the `features` map from /portal/me, so enabling a later phase needs no FE
 * rework). A customer never sees any staff/workspace internals.
 */

type NavItem = { key: string; label: string; icon: typeof Ticket; to?: string };

// key → feature flag from /portal/me. `to` set only for shipped screens.
const NAV: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { key: 'tickets', label: 'Tickets', icon: Ticket, to: '/tickets' },
  { key: 'monitoring', label: 'Monitoring', icon: Gauge, to: '/monitoring' },
  { key: 'agreements', label: 'Angebote & Verträge', icon: FileText, to: '/agreements' },
  { key: 'invoices', label: 'Rechnungen', icon: Receipt, to: '/rechnungen' },
  { key: 'sales_documents', label: 'Belege', icon: FileStack, to: '/sales-documents' },
  { key: 'ideas', label: 'Ziele & Ideen', icon: Lightbulb, to: '/ideas' },
  { key: 'proposals', label: 'Vorschläge', icon: Presentation, to: '/proposals' },
  { key: 'social', label: 'Social-Freigabe', icon: Share2, to: '/social' },
  { key: 'documents', label: 'Wissen / Dateien', icon: FolderKanban, to: '/documents' },
  { key: 'files', label: 'Dateien', icon: FolderOpen, to: '/dateien' },
  { key: 'forms', label: 'Fragebögen', icon: ClipboardList, to: '/forms' },
  { key: 'newsletters', label: 'Newsletter', icon: Mail, to: '/newsletter' },
  { key: 'booking', label: 'Termin buchen', icon: CalendarClock, to: '/termin' },
  { key: 'absence', label: 'Abwesenheit', icon: CalendarOff, to: '/abwesenheit' },
  { key: 'feedback', label: 'Feedback', icon: MessageSquarePlus, to: '/feedback' },
];

export function PortalLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [me, setMe] = useState<PortalMe | null>(null);

  useEffect(() => {
    portalApi.me().then(setMe).catch(() => {
      // Token invalid/expired or portal disabled → back to login.
      void logout();
      navigate('/login');
    });
  }, [navigate]);

  // Drive the i18n language from the contact's stored preference (null =
  // "Automatisch" → browser language). Runs on load + whenever the switcher
  // optimistically updates `me.preferredLanguage`.
  useEffect(() => {
    if (!me) return;
    const browser = navigator.language.slice(0, 2) === 'de' ? 'de' : 'en';
    void i18n.changeLanguage(me.preferredLanguage ?? browser);
  }, [me?.preferredLanguage, me]);

  const features = me?.features ?? {};

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/tickets" className="flex items-center gap-2 font-semibold">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            {me?.customer ? (
              <span className="hidden text-sm text-slate-500 sm:inline">
                {me.customer.name}
                <span className="mx-2 text-slate-300">·</span>
                {me.contact?.firstName} {me.contact?.lastName}
              </span>
            ) : null}
            {(me?.supportedLanguages?.length ?? 0) > 1 && me ? (
              <select
                aria-label="Sprache"
                value={me.preferredLanguage ?? ''}
                onChange={(e) => {
                  const next = e.target.value === '' ? null : e.target.value;
                  // Optimistic; reconcile with the server's echo.
                  setMe((prev) => (prev ? { ...prev, preferredLanguage: next } : prev));
                  portalApi.setLanguage(next).then(setMe).catch(() => undefined);
                }}
                className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-600 hover:text-slate-900"
              >
                <option value="">Automatisch</option>
                {me.supportedLanguages.map((code) => (
                  <option key={code} value={code}>
                    {languageLabel(code)}
                  </option>
                ))}
              </select>
            ) : null}
            <button
              type="button"
              onClick={() => openFeedback()}
              aria-label={t('feedback.trigger_aria')}
              title={t('feedback.trigger_aria')}
              className="inline-flex size-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <MessageSquarePlus className="size-5" />
            </button>
            <NotificationBell />
            <Link
              to="/einstellungen"
              aria-label={t('a11y.settings')}
              className={`inline-flex size-9 items-center justify-center rounded-full hover:bg-slate-100 ${
                pathname.startsWith('/einstellungen') ? 'text-[var(--brand-primary)]' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Settings className="size-5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                void logout();
                navigate('/login');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
            >
              <LogOut className="size-4" /> {t('action.logout')}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <nav className="hidden w-56 shrink-0 sm:block">
          <ul className="space-y-1">
            {NAV.map((item) => {
              const enabled = item.to !== undefined && features[item.key] === true;
              const active = item.to !== undefined && pathname.startsWith(item.to);
              const Icon = item.icon;

              const base = 'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm';
              if (enabled) {
                return (
                  <li key={item.key}>
                    <Link
                      to={item.to!}
                      className={`${base} ${active ? 'bg-[var(--brand-primary)] text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                    >
                      <Icon className="size-4" />
                      {t('nav.' + item.key)}
                    </Link>
                  </li>
                );
              }
              return (
                <li key={item.key}>
                  <span
                    className={`${base} cursor-not-allowed text-slate-400`}
                    title={t('nav.coming_soon')}
                  >
                    <Icon className="size-4" />
                    <span className="flex-1">{t('nav.' + item.key)}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                      {t('nav.soon_badge')}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </nav>

        <main className="min-w-0 flex-1">
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
      <Footer className="py-6" />
      <FeedbackWidget />
    </div>
  );
}
