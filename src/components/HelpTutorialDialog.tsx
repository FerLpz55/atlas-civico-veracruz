import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Image,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  MousePointerClick,
  Move,
  Plus,
  Search,
  X,
} from 'lucide-react';

interface HelpTutorialDialogProps {
  open: boolean;
  onClose: () => void;
}

interface TutorialItem {
  icon: typeof MapPin;
  label: string;
  detail: string;
}

interface TutorialStep {
  title: string;
  description: string;
  items: TutorialItem[];
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Elige un municipio',
    description:
      'Toca cualquiera de los seis municipios directamente sobre el mapa o selecciónalo en la lista del lado izquierdo.',
    items: [
      {
        icon: MapPin,
        label: 'En el mapa o en la lista',
        detail: 'Mendoza, Nogales, Huiloapan, Río Blanco, Orizaba e Ixtaczoquitlán.',
      },
      {
        icon: Search,
        label: 'Buscador superior',
        detail: 'Escribe el nombre de un municipio o colonia para ir directo.',
      },
    ],
  },
  {
    title: 'Muévete y acerca el mapa',
    description:
      'Arrastra con el ratón o con un dedo para recorrer el valle. Usa los botones de la esquina inferior derecha para acercar o cambiar la perspectiva.',
    items: [
      {
        icon: Move,
        label: 'Arrastrar para recorrer',
        detail: 'Mantén presionado y mueve el cursor hacia cualquier dirección.',
      },
      {
        icon: Plus,
        label: 'Acercar o alejar',
        detail: 'Usa los botones + y −, o gira la rueda del ratón.',
      },
      {
        icon: Layers,
        label: 'Vista 2D / 3D',
        detail: 'Alterna entre vista plana desde arriba y vista inclinada con cerros.',
      },
    ],
  },
  {
    title: 'Consulta obras y fotos reales',
    description:
      'Al entrar a un municipio, abre la pestaña "Obras 2026" para revisar los montos invertidos y las fotografías oficiales de avance.',
    items: [
      {
        icon: MousePointerClick,
        label: 'Puntos azules en el mapa',
        detail: 'Cada punto marca una obra registrada; tócalo para acercarte a su calle.',
      },
      {
        icon: Camera,
        label: 'Fotografías de campo',
        detail: 'Toca cualquier foto pequeña para verla en pantalla completa.',
      },
      {
        icon: Image,
        label: 'Cambiar año fiscal',
        detail: 'Puedes revisar reportes de 2026, 2025 o años anteriores.',
      },
    ],
  },
  {
    title: 'Vuelve al inicio cuando quieras',
    description:
      'Si acercaste demasiado el mapa o rotaste la vista, usa los controles de la esquina inferior derecha para regresar al valle completo.',
    items: [
      {
        icon: LocateFixed,
        label: 'Encuadrar los 6 municipios',
        detail: 'Regresa la cámara a la vista general de toda la región.',
      },
      {
        icon: Compass,
        label: 'Brújula al norte',
        detail: 'Endereza el mapa hacia el norte con un solo clic.',
      },
    ],
  },
];

export function HelpTutorialDialog({ open, onClose }: HelpTutorialDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setStepIdx(0);
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const step = TUTORIAL_STEPS[stepIdx];
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

  return (
    <dialog
      ref={dialogRef}
      className="tutorial-dialog"
      aria-labelledby="tutorial-heading"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="tutorial-sheet">
        <div className="tutorial-top">
          <span className="tutorial-counter tabular-nums">
            Paso {stepIdx + 1} de {TUTORIAL_STEPS.length}
          </span>
          <button
            type="button"
            className="lightbox-close"
            onClick={onClose}
            aria-label="Cerrar guía"
          >
            <X size={18} />
          </button>
        </div>

        <div className="tutorial-content">
          <h2 id="tutorial-heading" className="tutorial-heading">
            {step.title}
          </h2>
          <p className="tutorial-desc">{step.description}</p>

          <ul className="tutorial-list">
            {step.items.map((item) => {
              const ItemIcon = item.icon;
              return (
                <li key={item.label} className="tutorial-row">
                  <span className="tutorial-row-icon" aria-hidden="true">
                    {item.icon === Plus ? (
                      <span className="tutorial-plus-minus">
                        <Plus size={14} />
                        <Minus size={14} />
                      </span>
                    ) : (
                      <ItemIcon size={18} strokeWidth={1.9} />
                    )}
                  </span>
                  <div className="tutorial-row-text">
                    <strong>{item.label}</strong>
                    <span>{item.detail}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="tutorial-actions">
          <button
            type="button"
            className="tutorial-btn-ghost"
            onClick={() => (stepIdx > 0 ? setStepIdx((i) => i - 1) : onClose())}
          >
            {stepIdx > 0 ? (
              <>
                <ChevronLeft size={16} aria-hidden="true" />
                <span>Anterior</span>
              </>
            ) : (
              <span>Omitir</span>
            )}
          </button>

          {isLast ? (
            <button
              type="button"
              className="tutorial-btn-solid"
              onClick={onClose}
            >
              <span>Comenzar</span>
            </button>
          ) : (
            <button
              type="button"
              className="tutorial-btn-solid"
              onClick={() => setStepIdx((i) => i + 1)}
            >
              <span>Siguiente</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
