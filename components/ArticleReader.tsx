"use client";

interface ArticleReaderProps {
  title: string;
  source: string;
  url: string;
  onClose: () => void;
}

export default function ArticleReader({ title, source, url, onClose }: ArticleReaderProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4">
      <div className="bg-paper rounded-none sm:rounded-2xl w-full h-full sm:h-[85vh] sm:max-w-4xl flex flex-col overflow-hidden shadow-xl">
        <div className="border-b border-line p-3 sm:p-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-ink-muted mb-1">{source}</p>
            <h3 className="font-display text-sm sm:text-base text-ink truncate">{title}</h3>
            <p className="text-xs text-ink-muted mt-1 hidden sm:block">
              Certains sites empêchent l'affichage intégré — si la page reste
              blanche,{" "}
              <a href={url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                ouvre-la dans un nouvel onglet
              </a>
              .
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-ink-secondary hover:text-ink text-sm shrink-0 px-2 py-1"
            aria-label="Fermer"
          >
            Fermer ✕
          </button>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="sm:hidden text-xs text-accent px-3 py-2 border-b border-line"
        >
          Ouvrir dans un nouvel onglet ↗
        </a>
        <iframe src={url} title={title} className="flex-1 w-full" />
      </div>
    </div>
  );
}