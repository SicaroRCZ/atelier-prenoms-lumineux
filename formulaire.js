// Champs et envoi des formulaires, communs à la boutique et à la page Mon compte.
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const err = '<p class="erreur" role="alert"></p>';
export const champ = (id, l, o = '') => `<label class="champ">${l}<input name="${id}" id="f-${id}" ${o}></label>`;
export const secret = (id, l, neuf) => `<div class="champ"><label for="f-${id}">${l}</label><span class="mdp"><input name="${id}" id="f-${id}" type="password" required ${neuf ? 'minlength="8" maxlength="72" autocomplete="new-password" data-e="Il faut 8 caractères au minimum."' : 'autocomplete="current-password" data-e="Écris ton mot de passe."'}><button type="button" aria-label="Afficher le mot de passe" aria-pressed="false">Voir</button></span></div>`;
// f reçoit les valeurs ; b est le texte du bouton pendant l'envoi
export function formulaire(boite, f, b, rate) {
  const e = boite.querySelector('form'); e.noValidate = true; e.addEventListener('input', i => { if (i.target.getAttribute('aria-invalid')) { i.target.removeAttribute('aria-invalid'); e.querySelector('.erreur').textContent = ''; } });
  e.querySelectorAll('.mdp button').forEach(v => v.onclick = () => { const i = v.previousElementSibling, vu = i.type === 'password'; i.type = vu ? 'text' : 'password'; v.textContent = vu ? 'Cacher' : 'Voir'; v.setAttribute('aria-pressed', vu); });
  e.onsubmit = async ev => {
    ev.preventDefault(); const go = e.querySelector('.go'), x = e.querySelector('.erreur'), t = go.textContent; x.textContent = ''; e.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
    const faux = [...e.elements].find(i => i.willValidate && !i.validity.valid); if (faux) { faux.setAttribute('aria-invalid', 'true'); faux.focus(); x.textContent = faux.dataset.e || 'Remplis ce champ.'; return; }
    go.disabled = true; go.textContent = b; try { await f(Object.fromEntries(new FormData(e))); } catch (z) { if (!z.clair) console.error(z); x.textContent = z.clair ? z.message : 'Ça n\'a pas marché. Réessaie dans un instant.'; rate?.(z); } if (go.isConnected) { go.disabled = false; go.textContent = t; }
  };
}
