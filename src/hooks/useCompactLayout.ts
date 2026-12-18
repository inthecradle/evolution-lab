import { useEffect, useState } from "react";
import { COMPACT_LAYOUT_QUERY } from "../constants";

export function useCompactLayout(): boolean {
  const [compact, setCompact] = useState(
    () => window.matchMedia(COMPACT_LAYOUT_QUERY).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(COMPACT_LAYOUT_QUERY);
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return compact;
}
