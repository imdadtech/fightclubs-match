import { useEffect, useState } from "react";

/**
 * Hauteur (px) masquée par le clavier virtuel, 0 s'il est fermé.
 *
 * Sur mobile, le clavier ne redimensionne pas toujours la page : seul le
 * `visualViewport` (la zone réellement visible) rétrécit. On compare donc sa
 * hauteur à celle de la fenêtre pour savoir ce que le clavier recouvre.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      const hidden = window.innerHeight - vv.height - vv.offsetTop;
      // Seuil : ignore les petites variations (barre d'URL qui se replie).
      setInset(hidden > 80 ? Math.round(hidden) : 0);
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return inset;
}
