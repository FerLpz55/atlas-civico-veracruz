import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

interface HelpTutorialDialogProps {
  open: boolean;
  onClose: () => void;
}

interface TutorialItem {
  icon: string;
  label: string;
  detail: string;
  plusMinus?: boolean;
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
      'Toca cualquiera de los 212 municipios de Veracruz directamente sobre el mapa o búscalo por nombre o clave INEGI.',
    items: [
      {
        icon: 'location_on',
        label: 'En el mapa o en la lista',
        detail: 'Filtra por cualquiera de las 9 regiones oficiales del estado.',
      },
      {
        icon: 'search',
        label: 'Buscador superior',
        detail: 'Escribe el nombre o clave INEGI de cualquiera de los 212 municipios.',
      },
    ],
  },
  {
    title: 'Muévete y acerca el mapa',
    description:
      'Arrastra con el ratón o con un dedo para recorrer Veracruz. Usa los botones de la esquina inferior derecha para acercar o cambiar la perspectiva.',
    items: [
      {
        icon: 'open_with',
        label: 'Arrastrar para recorrer',
        detail: 'Mantén presionado y mueve el cursor hacia cualquier dirección.',
      },
      {
        icon: 'add',
        plusMinus: true,
        label: 'Acercar o alejar',
        detail: 'Usa los botones + y −, o gira la rueda del ratón.',
      },
      {
        icon: 'layers',
        label: 'Vista 2D / 3D',
        detail: 'Alterna entre vista plana desde arriba y vista inclinada con cerros.',
      },
    ],
  },
  {
    title: 'Consulta obras y fotos reales',
    description:
      'Al entrar a un municipio, abre la pestaña "Obras" para revisar los montos invertidos (2015–2026) y las fotografías oficiales de avance.',
    items: [
      {
        icon: 'touch_app',
        label: 'Puntos agrupados en el mapa',
        detail: 'Toca un círculo numerado para acercarte y ver cada obra registrada en su calle.',
      },
      {
        icon: 'photo_camera',
        label: 'Fotografías de campo',
        detail: 'Toca cualquier foto pequeña para verla en pantalla completa.',
      },
      {
        icon: 'rainy',
        label: 'Clima y radar de lluvia',
        detail: 'Consulta la temperatura actual y activa el botón Lluvia en el mapa para ver el radar.',
      },
    ],
  },
  {
    title: 'Vuelve al inicio cuando quieras',
    description:
      'Si acercaste demasiado el mapa o rotaste la vista, usa los controles de la esquina inferior derecha para regresar al estado completo.',
    items: [
      {
        icon: 'my_location',
        label: 'Encuadrar los 212 municipios',
        detail: 'Regresa la cámara a la vista general de todo el estado de Veracruz.',
      },
      {
        icon: 'explore',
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
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; <dialog> already closes with Escape.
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
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="tutorial-content">
          <h2 id="tutorial-heading" className="tutorial-heading">
            {step.title}
          </h2>
          <p className="tutorial-desc">{step.description}</p>

          <ul className="tutorial-list">
            {step.items.map((item) => (
              <li key={item.label} className="tutorial-row">
                <span className="tutorial-row-icon" aria-hidden="true">
                  {item.plusMinus ? (
                    <span className="tutorial-plus-minus">
                      <Icon name="add" size={16} />
                      <Icon name="remove" size={16} />
                    </span>
                  ) : (
                    <Icon name={item.icon} size={20} />
                  )}
                </span>
                <div className="tutorial-row-text">
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                </div>
              </li>
            ))}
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
                <Icon name="chevron_left" size={18} />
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
              <Icon name="chevron_right" size={18} />
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
