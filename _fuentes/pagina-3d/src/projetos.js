// Los proyectos del pozo, en el orden de la vuelta en el cilindro (de arriba hacia abajo). El pozo tiene 30 tarjetas
// (3 filas de 10): con menos proyectos, se repiten en orden hasta cerrar el cilindro; con más, los que pasan de 30
// quedan solo en la lista "Todos los proyectos" y en los "Próximos proyectos" del final del case.
// Cada uno tiene el id (el nombre de la carpeta de las imágenes), el nombre, el tipo (el nicho o qué es el proyecto), el
// año, el papel (lo que se hizo) y el texto del case en dos párrafos.
// Imágenes en public/projetos/<id>/: capa.webp (1600), card.webp (1024), card-p.webp (512, celular), 1.webp y 2.webp.
// El fonte/projetos.mjs genera las cinco a partir de tres capturas por proyecto (ver la guía).

export const PROJETOS = [
  {
    id: 'estilo-funes', nome: 'Estilo Funes', tipo: 'Página web · Sillones y muebles', ano: 2026, papel: 'Diseño y armado de la página web',
    texto: [
      'Estilo Funes fabrica sillones y muebles a medida en Funes. Querían una página para vender sus sillones y mostrar todo lo que hacen.',
      'Armé una página pensada para el celular, con “Armá tu sillón”: el cliente elige modelo, tela y color, y la consulta le llega armada por WhatsApp.',
    ],
  },
  {
    id: 'chivo-lomo', nome: 'Chivo', tipo: 'Placa para Instagram · Lomo Huella', ano: 2026, papel: 'Placa para Instagram',
    texto: [
      'Placa para presentar el Lomo Huella.',
      'El sándwich desarmado capa por capa, con cada ingrediente señalado: lomo de ternera, cheddar, panceta, aros de cebolla morada y mayonesa de hierbas.',
    ],
  },
  {
    id: 'chivo-cartas', nome: 'Chivo', tipo: 'Cartas impresas · Restaurante', ano: 2026, papel: 'Carta del local en A3 y cartas del evento',
    texto: [
      'Chivo es un restaurante de Funes. Necesitaba la carta del local lista para imprimir y, después, dos cartas especiales para su evento en la calle.',
      'Respeté su estilo de siempre (el amarillo, el chivo, la letra) y le di orden y prolijidad a toda la carta.',
    ],
  },
  {
    id: 'chivo-chorreando', nome: 'Chivo', tipo: 'Placa para Instagram · Fin de semana', ano: 2026, papel: 'Placa para Instagram',
    texto: [
      'Placa para el fin de semana del 11 al 13 de diciembre.',
      'Las letras chorrean salsa y una nota escrita a mano dice “Acá la salsa no se mide”.',
    ],
  },
  {
    id: 'chivo-digital', nome: 'Chivo', tipo: 'Carta para celular', ano: 2026, papel: 'Carta para celular',
    texto: [
      'Además de la carta impresa, Chivo necesitaba una versión para mandar por WhatsApp.',
      'Armé la carta para leerla cómoda en el celular: seis hojas largas, con el mismo estilo que la impresa.',
    ],
  },
  {
    id: 'chivo-evento', nome: 'Chivo', tipo: 'Placa para Instagram · Evento', ano: 2026, papel: 'Placa para Instagram',
    texto: [
      'Placa para el sábado 12 de diciembre, cuando Chivo cortó la calle para el festival Funes Vibra.',
      'Cintas de “calle cortada” cruzadas sobre la foto, y lo que se servía: burgers, pizzas, papas, pintas, tragos y Miller.',
    ],
  },
  {
    id: 'chivo-feriado', nome: 'Chivo', tipo: 'Placa para Instagram · Feriado', ano: 2026, papel: 'Placa para Instagram',
    texto: [
      'Placa para el feriado del 8 de diciembre, con la Miller, que es sponsor del local.',
      'Fondo oscuro, letras grandes y la comida bien grande: el estilo que después siguieron las placas de todas las semanas.',
    ],
  },
];

export const COLUNAS = 10;
export const FILEIRAS = 3;
