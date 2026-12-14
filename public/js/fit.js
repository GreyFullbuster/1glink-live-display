'use strict';

/**
 * Adapte un écran à n'importe quelle taille de zone (TV, iframe, navigateur, portrait ou paysage).
 *
 * Toutes les dimensions des écrans sont exprimées en rem. Ce module :
 * 1. essaie les mises en page (attribut data-layout sur <html>) ;
 * 2. calcule pour chacune la plus grande valeur de 1rem qui fait tout tenir dans la fenêtre ;
 * 3. garde la mise en page qui permet le plus grand texte.
 *
 * Les mises en page sont groupées par niveaux, du plus complet au plus simple. On ne passe
 * au niveau suivant (moins d'informations) que si 1rem deviendrait plus petit que
 * `minFontSize` pixels.
 *
 * Options :
 * - tiers : [[{ name, width, height, bias }, ...], ...] ou fonction (largeur, hauteur) => tiers.
 *   width/height : taille approximative du contenu de la mise en page, en rem.
 *   Une dimension à 0 n'est pas contrainte (contenu qui défile dans ce sens, par exemple).
 *   bias (facultatif, 1 par défaut) : préférence ; 0.85 = retenue seulement si 1rem y est
 *   au moins 15 % plus grand qu'ailleurs.
 *   maxGrowth (facultatif, 1.25 par défaut) : agrandissement maximal au-delà de l'estimation ;
 *   1 = l'estimation est la taille visée, réduite seulement en cas de débordement.
 * - boxes : fonction qui renvoie les éléments de taille fixe dont le contenu ne doit pas déborder.
 * - minFontSize : seuil de lisibilité de 1rem, en pixels.
 *
 * Renvoie `fit()` (nouveau calcul complet, après un changement de contenu important).
 * `fit.verify()` ne recalcule que si le contenu déborde (petit changement de texte).
 */
function fitScreen({ tiers, boxes, minFontSize = 12 }) {
  const html = document.documentElement;
  // L'estimation peut être fausse d'un quart au plus : au-delà, on ne cherche pas.
  const MAX_GROWTH = 1.25;
  let lastSize = '';

  const overflows = (element) =>
    element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1;

  // Pour que le débordement d'un bloc se voie sur la boîte, les grilles des écrans évitent
  // overflow: hidden sur leurs blocs et les blocs à cheval sur une rangée en fr.
  const anyOverflow = () => boxes().some((box) => box && overflows(box));

  const fitsAt = (size) => {
    html.style.fontSize = `${size}px`;
    return !anyOverflow();
  };

  /** Applique la mise en page et renvoie la plus grande taille de 1rem qui ne déborde pas. */
  function largestSize(layout, estimate) {
    html.dataset.layout = layout.name;
    const growth = layout.maxGrowth ?? MAX_GROWTH;

    let low;
    let high;
    if (fitsAt(estimate)) {
      if (growth <= 1 || fitsAt(estimate * growth)) return estimate * growth;
      low = estimate;
      high = estimate * growth;
    } else {
      high = estimate;
      low = estimate * 0.7;
      while (low > 2 && !fitsAt(low)) {
        high = low;
        low *= 0.7;
      }
    }

    // Dichotomie : précision d'environ 1 %.
    for (let step = 0; step < 5; step++) {
      const middle = (low + high) / 2;
      if (fitsAt(middle)) low = middle;
      else high = middle;
    }

    return low;
  }

  function fit() {
    const width = html.clientWidth;
    const height = html.clientHeight;
    if (!width || !height) return;

    const levels = typeof tiers === 'function' ? tiers(width, height) : tiers;
    let choice = null;
    let fallback = null;

    for (const level of levels) {
      const candidates = level
        .map((layout) => {
          const estimate = Math.min(width / layout.width, height / layout.height);
          const bias = layout.bias ?? 1;
          return { layout, estimate, bias, ceiling: estimate * (layout.maxGrowth ?? MAX_GROWTH) * bias };
        })
        .sort((a, b) => b.ceiling - a.ceiling);

      let best = null;
      for (const { layout, estimate, bias, ceiling } of candidates) {
        // Cette mise en page ne peut pas faire mieux que la meilleure déjà trouvée.
        if (best && ceiling <= best.score) break;
        const size = largestSize(layout, estimate);
        if (!best || size * bias > best.score) best = { layout, size, score: size * bias };
      }

      if (best.size >= minFontSize) {
        choice = best;
        break;
      }
      if (!fallback || best.size > fallback.size) fallback = best;
    }

    choice ??= fallback;
    html.dataset.layout = choice.layout.name;
    html.style.fontSize = `${choice.size}px`;
    lastSize = `${width}x${height}`;
  }

  fit.verify = () => {
    if (anyOverflow()) fit();
  };

  let frame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (`${html.clientWidth}x${html.clientHeight}` !== lastSize) fit();
    });
  });

  fit();
  return fit;
}
