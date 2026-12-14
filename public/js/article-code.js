'use strict';

// Le code et le titre sont remplacés dans le même rendu, avant la pagination.
function showArticleCode(link) {
  const box = document.querySelector('.article-code');
  box.hidden = true;
  box.replaceChildren();
  if (!link) return false;
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    if (!/(^|\.)(service-public\.gouv\.fr|service-public\.fr|bfmtv\.com)$/.test(url.hostname)) return false;
    const code = qrcode(0, 'L');
    code.addData(url.href);
    code.make();
    box.innerHTML = code.createSvgTag({ scalable: true });
    box.hidden = false;
    return true;
  } catch {
    // Un lien invalide ou trop long ne doit jamais interrompre la rotation.
    return false;
  }
}
