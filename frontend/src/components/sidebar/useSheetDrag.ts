import { useCallback, useRef, type RefObject } from 'react';

interface UseSheetDragOptions {
  panelRef: RefObject<HTMLElement | null>;
  sheetExpanded: boolean;
  onTogglePanel: () => void;
  onToggleSheetExpand?: () => void;
}

const isMobileViewport = () => typeof window !== 'undefined' && window.innerWidth <= 860;

export function useSheetDrag({
  panelRef,
  sheetExpanded,
  onTogglePanel,
  onToggleSheetExpand,
}: UseSheetDragOptions) {
  const rafRef = useRef<number | null>(null);
  const dragStateRef = useRef({
    active: false,
    startY: 0,
    startTime: 0,
    lastY: 0,
    fromScrollTop: false,
    moved: false,
  });

  const beginSheetDrag = useCallback(
    (clientY: number, fromScrollTop: boolean) => {
      if (!isMobileViewport() || !panelRef.current) return;
      dragStateRef.current = {
        active: true,
        startY: clientY,
        startTime: performance.now(),
        lastY: clientY,
        fromScrollTop,
        moved: false,
      };
    },
    [panelRef]
  );

  const moveSheetDrag = useCallback(
    (clientY: number) => {
      const st = dragStateRef.current;
      const panel = panelRef.current;
      if (!st.active || !panel) return;
      const dy = clientY - st.startY;
      if (st.fromScrollTop && dy <= 0) {
        panel.classList.remove('is-dragging');
        panel.style.transform = '';
        return;
      }
      if (Math.abs(dy) < 5 && !st.moved) return;
      st.moved = true;
      st.lastY = clientY;
      panel.classList.add('is-dragging');
      const basePx = sheetExpanded ? 0 : Math.round(window.innerHeight * 0.34);
      const rawY = basePx + dy;
      const targetY = rawY < 0 ? rawY * 0.22 : rawY;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (panelRef.current) {
          panelRef.current.style.transform = `translate3d(0, ${targetY.toFixed(1)}px, 0)`;
        }
        rafRef.current = null;
      });
    },
    [panelRef, sheetExpanded]
  );

  const endSheetDrag = useCallback(
    (clientY: number) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const st = dragStateRef.current;
      const panel = panelRef.current;
      if (!st.active) return;
      st.active = false;
      if (!panel) return;
      panel.classList.remove('is-dragging');
      panel.style.transform = '';
      if (!st.moved) return;
      const dy = clientY - st.startY;
      const velocity = dy / Math.max(16, performance.now() - st.startTime);
      if (dy > 60 || velocity > 0.42) {
        if (sheetExpanded) onToggleSheetExpand?.();
        else onTogglePanel();
      } else if (!st.fromScrollTop && (dy < -48 || velocity < -0.38)) {
        if (!sheetExpanded) onToggleSheetExpand?.();
      }
    },
    [onTogglePanel, onToggleSheetExpand, panelRef, sheetExpanded]
  );

  return { dragStateRef, beginSheetDrag, moveSheetDrag, endSheetDrag };
}
