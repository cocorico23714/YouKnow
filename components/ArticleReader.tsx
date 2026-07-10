"use client";

interface ArticleReaderProps {
  title: string;
  source: string;
  url: string;
  onClose: () => void;
}

export default function ArticleReader({ title, source, url, onClose }: ArticleReaderProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-paper rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-xl">
        <div className="border-b border-line p-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-ink-muted mb-1">{source}</p>
            <h3 className="font-display text-base text-ink truncate">{title}</h3>
            <p className="text-xs text-ink-muted mt-1">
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
        <iframe src={url} title={title} className="flex-1 w-full" />
      </div>
    </div>
  );
}
