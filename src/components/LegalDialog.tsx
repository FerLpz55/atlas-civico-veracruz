import { useEffect, useRef } from 'react';
import { Icon } from './Icon';

interface LegalDialogProps {
  open: boolean;
  onClose: () => void;
}

export function LegalDialog({ open, onClose }: LegalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="tutorial-dialog legal-dialog"
      aria-labelledby="legal-heading"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="tutorial-sheet">
        <div className="tutorial-top">
          <span className="tutorial-counter">Términos y condiciones</span>
          <button
            type="button"
            className="lightbox-close"
            onClick={onClose}
            aria-label="Cerrar aviso legal"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="legal-content">
          <h2 id="legal-heading" className="tutorial-heading">
            Aviso legal y condiciones de uso
          </h2>

          <div className="legal-block">
            <h3>1. Solo para consulta informativa</h3>
            <p>
              Esta plataforma es una herramienta ciudadana independiente, gratuita y apartidista
              de consulta estadística y cartográfica. No representa, no sustituye ni tiene
              afiliación oficial con ningún ayuntamiento, dependencia estatal, federal ni partido
              político.
            </p>
          </div>

          <div className="legal-block">
            <h3>2. Origen y responsabilidad de los datos</h3>
            <p>
              La información mostrada se recopila de portales públicos de acceso abierto, entre
              ellos el Órgano de Fiscalización Superior del Estado de Veracruz (ORFIS / SIMVER),
              INEGI, CONEVAL, H. Congreso del Estado de Veracruz, SEFIPLAN, SIOP, SECTUR, Data
              México, OpenStreetMap, Esri World Imagery, Wikimedia Commons y cobertura periodística
              regional. La veracidad y actualización de los datos reportados por los municipios
              corresponde exclusivamente a cada ente emisor, conforme al Artículo 30 de la Ley
              Núm. 364 de Fiscalización Superior y Rendición de Cuentas del Estado de Veracruz.
            </p>
          </div>

          <div className="legal-block">
            <h3>3. Alcance y limitación de responsabilidad</h3>
            <p>
              Los límites territoriales, altitudes, ubicaciones aproximadas de obra y cifras se
              presentan únicamente con fines de referencia y divulgación. El servicio se ofrece
              &ldquo;tal cual&rdquo;, sin garantía de exactitud absoluta o disponibilidad continua,
              y no constituye documento oficial, pericial ni legal. El uso que se dé a esta
              información es responsabilidad exclusiva de quien la consulta.
            </p>
          </div>

          <div className="legal-block">
            <h3>4. Propiedad intelectual y derechos</h3>
            <p>
              Las imágenes satelitales, fotografías de avance físico, mapas base y nombres
              institucionales pertenecen a sus respectivos autores y entidades públicas. Cada
              sección incluye el enlace a la fuente original para su verificación directa.
            </p>
          </div>

          <div className="legal-block">
            <h3>5. Privacidad</h3>
            <p>
              Este sitio no solicita registro, no recopila datos personales ni emplea rastreadores
              publicitarios. Únicamente guarda en el almacenamiento local del navegador si el
              usuario ya aceptó este aviso y si cerró la guía rápida de uso.
            </p>
          </div>
        </div>

        <div className="tutorial-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="tutorial-btn-solid"
            onClick={onClose}
          >
            <span>Aceptar y continuar</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
