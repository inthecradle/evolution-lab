import { useCallback, useRef } from "react";
import type { PointerEvent } from "react";

export function usePointerDrag<T>(
  onDrag: (event: PointerEvent<SVGSVGElement>, startData: T) => void,
) {
  const dragRef = useRef<T | null>(null);

  const start = useCallback(
    (
      event: PointerEvent<SVGElement>,
      data: T,
      captureTarget?: Element | null,
    ) => {
      dragRef.current = data;
      (captureTarget ?? event.currentTarget).setPointerCapture(event.pointerId);
    },
    [],
  );

  const end = useCallback((event: PointerEvent<SVGSVGElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const handlers = {
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (dragRef.current !== null) {
        onDrag(event, dragRef.current);
      }
    },
    onPointerUp: end,
    onPointerCancel: end,
  };

  return { start, handlers };
}
