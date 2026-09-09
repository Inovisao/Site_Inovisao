import type { DataStateTranslations } from '../../i18n/translations';

interface DataStateProps {
  status: 'loading' | 'error';
  labels: DataStateTranslations;
  onRetry: () => void;
}

/**
 * Aviso de carregamento e de falha ao buscar dados no Strapi, com o mesmo
 * desenho em todas as páginas.
 */
export default function DataState({ status, labels, onRetry }: DataStateProps) {
  if (status === 'loading') {
    return (
      <p className="flex items-center justify-center gap-3 py-14 text-sm font-medium text-[#5a6a92]" role="status">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-[#dfe9ff] border-t-[#2f6be6] motion-reduce:animate-none"
          aria-hidden="true"
        />
        {labels.loading}
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-14 text-center" role="alert">
      <p className="max-w-md text-sm font-medium text-[#40527a]">{labels.error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-full bg-[#202863] px-6 py-2.5 text-sm font-semibold text-white transition duration-200 ease-out hover:bg-[#2f6be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
      >
        {labels.retry}
      </button>
    </div>
  );
}
