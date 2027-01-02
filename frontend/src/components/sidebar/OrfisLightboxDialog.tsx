import { useEffect, useRef } from 'react';
import { Icon } from '../Icon';
import type { OrfisObra, OrfisObraPhoto } from '../../domain/types';

interface OrfisLightboxDialogProps {
  photos: OrfisObraPhoto[];
  selectedObra: OrfisObra | null;
  lightboxIdx: number | null;
  onChangeIdx: (idx: number | null) => void;
}

export function OrfisLightboxDialog({
  photos,
  selectedObra,
  lightboxIdx,
  onChangeIdx,
}: OrfisLightboxDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (lightboxIdx !== null && !dlg.open) dlg.showModal();
    else if (lightboxIdx === null && dlg.open) dlg.close();
  }, [lightboxIdx]);

  const activePhoto =
    lightboxIdx !== null && photos[lightboxIdx] ? photos[lightboxIdx] : null;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; <dialog> already closes with Escape.
    <dialog
      ref={dialogRef}
      className="orfis-lightbox"
      aria-labelledby="lightbox-title"
      onClose={() => onChangeIdx(null)}
      onClick={(e) => {
        if (e.target === dialogRef.current) onChangeIdx(null);
      }}
    >
      {activePhoto && (
        <div className="lightbox-card">
          <div className="lightbox-header">
            <div>
              <span className="lightbox-month">{activePhoto.month || 'Reporte ORFIS'}</span>
              <h2 id="lightbox-title" className="lightbox-title">
                Obra #{selectedObra?.Numero}
              </h2>
            </div>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => onChangeIdx(null)}
              aria-label="Cerrar fotografía"
            >
              <Icon name="close" size={20} />
            </button>
          </div>

          <div className="lightbox-media">
            <img
              src={activePhoto.url}
              alt={activePhoto.caption || activePhoto.month}
              referrerPolicy="no-referrer"
            />
          </div>

          <p className="lightbox-caption">
            {activePhoto.caption || 'Evidencia fotográfica registrada en SIMVER.'}
          </p>

          <div className="lightbox-footer">
            <div className="lightbox-nav">
              <button
                type="button"
                className="lightbox-nav-btn"
                disabled={lightboxIdx === 0}
                onClick={() => onChangeIdx(lightboxIdx !== null && lightboxIdx > 0 ? lightboxIdx - 1 : lightboxIdx)}
              >
                <Icon name="chevron_left" size={17} />
                <span>Anterior</span>
              </button>
              <span className="lightbox-count tabular-nums">
                {(lightboxIdx ?? 0) + 1} / {photos.length}
              </span>
              <button
                type="button"
                className="lightbox-nav-btn"
                disabled={lightboxIdx === photos.length - 1}
                onClick={() =>
                  onChangeIdx(
                    lightboxIdx !== null && lightboxIdx < photos.length - 1 ? lightboxIdx + 1 : lightboxIdx
                  )
                }
              >
                <span>Siguiente</span>
                <Icon name="chevron_right" size={17} />
              </button>
            </div>
            <a
              href={activePhoto.url}
              target="_blank"
              rel="noopener noreferrer"
              className="gm-source-link"
            >
              <span>Abrir imagen original</span>
              <Icon name="open_in_new" size={14} />
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}
