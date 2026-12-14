'use strict';

/**
 * Écran Social wall : contenu statique pour l'instant, mis à l'échelle par js/fit.js.
 */
(function () {
  // Mises en page (voir css/social.css), de la plus complète à la plus simple.
  // Largeur et hauteur du contenu en rem : point de départ du calcul de js/fit.js.
  const LAYOUTS = [
    [
      { name: 'landscape', width: 80, height: 45 },
      { name: 'portrait', width: 40, height: 70 },
      { name: 'panorama', width: 110, height: 32 },
      // Sans texte des cartes : retenue seulement si le texte y est nettement plus grand.
      { name: 'banner', width: 115, height: 18, bias: 0.85 },
    ],
    [
      { name: 'compact', width: 40, height: 22 },
      { name: 'compact-tall', width: 24, height: 40 },
      { name: 'strip', width: 85, height: 7 },
    ],
    [
      { name: 'mini', width: 20, height: 18 },
      { name: 'mini-wide', width: 36, height: 13 },
    ],
  ];

  const page = document.querySelector('.social-page');
  fitScreen({ tiers: LAYOUTS, boxes: () => [page] });
})();
