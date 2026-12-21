// Tab dentro de una ventana (case, lista, menú, contacto): del último vuelve al primero, y viceversa.
const FOCAVEIS = 'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])';

export function prendeFoco(e, raiz) {
  if (e.key !== 'Tab') return;
  const lista = [...raiz.querySelectorAll(FOCAVEIS)].filter(n => n.getClientRects().length);
  if (!lista.length) return;
  const primeiro = lista[0];
  const ultimo = lista[lista.length - 1];
  const fora = !raiz.contains(document.activeElement);
  if (e.shiftKey && (fora || document.activeElement === primeiro)) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && (fora || document.activeElement === ultimo)) { e.preventDefault(); primeiro.focus(); }
}
