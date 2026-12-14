// Descarga todo antes de abrir (la línea de la apertura muestra la descarga de verdad, en bytes) y devuelve los archivos como
// Blob. Un archivo que falle no traba la apertura: vuelve null y quien lo usa decide (una tarjeta sin foto sale del anillo).
export async function baixa(itens, aoProgresso) {
  const total = itens.reduce((s, a) => s + a.peso, 0);
  const feito = new Map();
  const avisa = () => {
    let s = 0;
    for (const v of feito.values()) s += v;
    aoProgresso(Math.min(1, s / total));
  };
  return Promise.all(itens.map(async (a) => {
    try {
      const r = await fetch(a.url);
      if (!r.ok) throw new Error(`${r.status} ${a.url}`);
      const tamanho = Number(r.headers.get('content-length')) || a.peso;
      const tipo = r.headers.get('content-type') || '';
      if (!r.body) {
        const b = await r.blob();
        feito.set(a.url, a.peso);
        avisa();
        return b;
      }
      const leitor = r.body.getReader();
      const partes = [];
      let n = 0;
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        partes.push(value);
        n += value.length;
        feito.set(a.url, a.peso * Math.min(1, n / tamanho));
        avisa();
      }
      feito.set(a.url, a.peso);
      avisa();
      return new Blob(partes, { type: tipo });
    } catch (erro) {
      console.warn('[bounce] no se descargó', a.url, erro);
      feito.set(a.url, a.peso);
      avisa();
      return null;
    }
  }));
}

export const proximoQuadro = () => new Promise((r) => requestAnimationFrame(() => r()));
