import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileDown, FileText, Loader2 } from 'lucide-react';

import { formatDate, intlLocale } from '@/lib/intl';
import { portalApi, type PortalSalesDocument } from '@/lib/portal';

// "Belege": the sales documents issued to this customer (quotes, order
// confirmations, delivery notes, invoices, credit notes, cancellations), each
// with its archived PDF — the same file the customer received by mail.
// Feature-gated by `sales_documents`.

function formatAmount(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(intlLocale(), { style: 'currency', currency }).format(minor / 100);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
}

export function SalesDocumentsPage() {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<PortalSalesDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState<string | null>(null);

  useEffect(() => {
    portalApi
      .salesDocuments()
      .then(setDocuments)
      .catch(() => setError(t('sales_documents.error_load_failed')));
  }, [t]);

  const download = async (d: PortalSalesDocument) => {
    setLoadingPdf(d.id);
    setError(null);
    try {
      const blob = await portalApi.salesDocumentPdf(d.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${d.number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      // The API explains a temporary outage (503) in the customer's language.
      const data = (err as { response?: { data?: Blob } })?.response?.data;
      const detail = data instanceof Blob ? ((JSON.parse(await data.text()) as { detail?: string }).detail ?? null) : null;
      setError(detail ?? t('sales_documents.pdf_failed'));
    } finally {
      setLoadingPdf(null);
    }
  };

  if (!documents && !error) return <p className="text-sm text-slate-500">{t('app.loading')}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{t('sales_documents.page_title')}</h1>
        <p className="text-sm text-slate-500">{t('sales_documents.page_subtitle')}</p>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {documents && documents.length === 0 ? (
        <p className="text-sm text-slate-500">{t('sales_documents.empty')}</p>
      ) : null}

      {documents && documents.length > 0 ? (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {documents.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <FileText className="size-4 shrink-0 text-slate-400" />
                  <span className="text-sm font-medium">{d.typeLabel}</span>
                  <span className="font-mono text-xs text-slate-500">{d.number}</span>
                  {d.cancelled ? (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {t('sales_documents.cancelled')}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {formatDate(d.documentDate, { dateStyle: 'medium' })}
                  {d.subject ? ` · ${d.subject}` : ''}
                  {d.corrects ? ` · ${t('sales_documents.corrects', { number: d.corrects })}` : ''}
                  {d.dueDate && !d.cancelled ? ` · ${t('sales_documents.due', { date: formatDate(d.dueDate, { dateStyle: 'medium' }) })}` : ''}
                  {d.prepaidAt ? ` · ${t('sales_documents.prepaid', { date: formatDate(d.prepaidAt, { dateStyle: 'medium' }) })}` : ''}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {d.type !== 'delivery_note' ? (
                  <span className={`tabular-nums text-sm font-medium ${d.cancelled ? 'text-slate-400 line-through' : ''}`}>
                    {formatAmount(d.grossMinor, d.currency)}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => void download(d)}
                  disabled={loadingPdf !== null}
                  aria-label={`${t('sales_documents.pdf')} ${d.number}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {loadingPdf === d.id ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
                  {t('sales_documents.pdf')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
