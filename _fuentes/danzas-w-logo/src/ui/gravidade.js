// El interruptor "Gravedad" del pie de página: derriba los anillos de la inscripción (y los levanta de vuelta)
export function iniciaGravidade({ aoMudar }) {
  const b = document.querySelector('.gravidade');
  b.addEventListener('click', () => {
    const sim = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(sim));
    aoMudar(sim);
  });
}
