// Los datos que arma el sitio: estilos, horario de la semana, tarjetas de los grupos, escenarios y grupos por edad (los textos
// fijos, como Nosotros y la inscripción, están en el HTML de las secciones).
// Todo sale de lo que Danzas W publica (horarios de septiembre 2026, flyer de inscripciones, posteos de los cierres).

const WA = '5493416530378';
// enlace de WhatsApp con el mensaje ya escrito
export const wa = (msg) => `https://api.whatsapp.com/send?phone=${WA}&text=${encodeURIComponent(msg)}`;

export const ESCOLA = {
  nome: 'Danzas W',
  whatsapp: { texto: '341 653-0378', link: wa('¡Hola! Quiero reservar un lugar en Danzas W.') },
  instagram: { texto: '@danzas.w', link: 'https://www.instagram.com/danzas.w/' },
  direccion: 'Gustavo Cochet 162A, Funes',
  horario: 'Lun a vie, desde las 17:00',
};

export const MODALIDADES = [
  { id: 'infantil', nome: 'Danza infantil' },
  { id: 'clasico', nome: 'Clásico' },
  { id: 'espanol', nome: 'Español' },
  { id: 'urbano', nome: 'Urbano' },
  { id: 'folclore', nome: 'Folclore' },
  { id: 'ritmos', nome: 'Ritmos' },
  { id: 'teatro', nome: 'Teatro infantil' },
  { id: 'atr', nome: 'ATR' },
  { id: 'flamenco', nome: 'Flamenco' },
  { id: 'buleria', nome: 'Bulería' },
];

export const DIAS = [
  { id: 'seg', nome: 'Lunes', curto: 'Lun' },
  { id: 'ter', nome: 'Martes', curto: 'Mar' },
  { id: 'qua', nome: 'Miércoles', curto: 'Mié' },
  { id: 'qui', nome: 'Jueves', curto: 'Jue' },
  { id: 'sex', nome: 'Viernes', curto: 'Vie' },
];

// [día, hora, estilo, grupo, profe, sala] — profe y sala no están publicados: quedan vacíos y no se muestran
const G = [
  ['seg', '17:00', 'infantil', 'Preiniciación', '', ''],
  ['seg', '17:30', 'infantil', 'Iniciación', '', ''],
  ['seg', '18:00', 'infantil', 'Infantil 1', '', ''],
  ['seg', '18:30', 'infantil', 'Infantil 2', '', ''],
  ['seg', '19:00', 'espanol', 'Juvenil', '', ''],
  ['seg', '20:00', 'atr', 'ATR', '', ''],
  ['ter', '18:00', 'urbano', 'Kids 1', '', ''],
  ['ter', '18:30', 'infantil', 'Infantil 3', '', ''],
  ['ter', '19:00', 'urbano', 'Kids 2', '', ''],
  ['ter', '20:00', 'urbano', 'Adolescentes (+14)', '', ''],
  ['qua', '17:00', 'infantil', 'Preiniciación', '', ''],
  ['qua', '17:30', 'infantil', 'Iniciación', '', ''],
  ['qua', '18:00', 'infantil', 'Infantil 1', '', ''],
  ['qua', '18:30', 'infantil', 'Infantil 2', '', ''],
  ['qua', '19:00', 'clasico', 'Juvenil y adultos', '', ''],
  ['qua', '20:00', 'atr', 'ATR', '', ''],
  ['qui', '18:00', 'urbano', 'Kids 1', '', ''],
  ['qui', '18:30', 'infantil', 'Infantil 3', '', ''],
  ['qui', '19:00', 'urbano', 'Kids 2', '', ''],
  ['qui', '20:00', 'urbano', 'Adolescentes (+14)', '', ''],
  ['sex', '17:30', 'espanol', 'Amateur', '', ''],
  ['sex', '17:30', 'teatro', 'Teatro infantil', '', ''],
  ['sex', '18:30', 'espanol', 'Intermedio', '', ''],
  ['sex', '19:00', 'atr', 'ATR', '', ''],
];
export const GRADE = G.map(([dia, hora, modalidade, turma, prof, sala]) => ({ dia, hora, modalidade, turma, prof, sala }));

export const nomeModalidade = (id) => MODALIDADES.find((m) => m.id === id)?.nome ?? id;

export const CATEGORIAS = [
  { id: 'todas', nome: 'Todas' },
  { id: 'aulas', nome: 'Clases' },
  { id: 'espetaculos', nome: 'Espectáculos' },
  { id: 'eventos', nome: 'Cursos' },
  { id: 'bastidores', nome: 'La escuela' },
];

// Las tarjetas que giran alrededor del hombre del hero. Foto (public/img/cartoes/<img>.webp) o cartel dibujado en código
// (cartaz: el nombre de uno de los carteles de src/gl/cartazes.js). leve: true = también entra en el celular.
export const CARTOES = [
  {
    id: 'espanol', categoria: 'espetaculos', img: 'espanol-escena', leve: true,
    titulo: 'Español en escena', subtitulo: 'Danza española · juvenil, amateur e intermedio',
    texto: 'Lo que se ensaya en el año se baila arriba de un escenario, con vestuario y luces de teatro. Español tiene grupo juvenil los lunes y amateur e intermedio los viernes.',
    modalidade: 'espanol',
  },
  {
    id: 'urbano-kids', categoria: 'aulas', img: 'urbano-kids', leve: true,
    titulo: 'Urbano Kids', subtitulo: 'Martes y jueves · 18 y 19 hs',
    texto: 'Dos grupos de Kids, según la edad, y Urbano Adol para mayores de 14 a las 20 hs. Las clases son en el salón de Gustavo Cochet 162A.',
    modalidade: 'urbano',
  },
  {
    id: 'inscripciones', categoria: 'eventos', cartaz: 'aulao', leve: true,
    titulo: 'Inscripciones', subtitulo: 'Desde 3 años hasta adultos mayores',
    texto: 'Los cupos de cada grupo son limitados. Escribinos por WhatsApp con la edad y el estilo, y te decimos en qué grupo hay lugar.',
  },
  {
    id: 'cierre-2026', categoria: 'espetaculos', img: 'cierre-2026', leve: true,
    titulo: 'Una Navidad bajo sospecha', subtitulo: 'Cierre 2026 · 12 de diciembre · Teatro Astengo',
    texto: 'El espectáculo de fin de año de la escuela, con todos los grupos, en el Teatro Astengo de Rosario.',
  },
  {
    id: 'urbano-escena', categoria: 'espetaculos', img: 'urbano-escena', leve: true,
    titulo: 'Urbano Kids en el escenario', subtitulo: 'Urbano · Kids 1 y Kids 2',
    texto: 'Los Kids también cierran el año en el teatro, con coreografía y vestuario propios.',
    modalidade: 'urbano',
  },
  {
    id: 'infantil', categoria: 'aulas', cartaz: 'intensivo', leve: true,
    titulo: 'Danza infantil', subtitulo: 'Desde los 3 años · lunes a jueves',
    texto: 'Preiniciación, Iniciación e Infantil 1 y 2 los lunes y miércoles desde las 17 hs; Infantil 3 los martes y jueves a las 18:30.',
    modalidade: 'infantil',
  },
  {
    id: 'buleria', categoria: 'eventos', img: 'buleria', leve: true,
    titulo: 'Curso de bulería', subtitulo: 'Flamenco · con guitarra en vivo',
    texto: 'Un curso de bulería con guitarra en vivo, en el salón de la escuela. Escribinos para enterarte del próximo.',
    modalidade: 'flamenco',
  },
  {
    id: 'escuela', categoria: 'bastidores', img: 'escuela', leve: true,
    titulo: 'El instituto', subtitulo: 'Gustavo Cochet 162A · Funes',
    texto: 'La W en la puerta y el salón de espejos adentro. Las clases son de lunes a viernes, desde las 17 hs.',
  },
  {
    id: 'teatro', categoria: 'aulas', cartaz: 'mostra', leve: true,
    titulo: 'Teatro infantil', subtitulo: 'Viernes · 17:30',
    texto: 'Teatro para chicos los viernes a las 17:30, a la misma hora que Español Amateur.',
    modalidade: 'teatro',
  },
  {
    id: 'urbano-cartel', categoria: 'aulas', cartaz: 'batalha', leve: true,
    titulo: 'Urbano', subtitulo: 'Kids 1, Kids 2 y Adolescentes',
    texto: 'Martes y jueves: Kids 1 a las 18, Kids 2 a las 19 y Adolescentes (+14) a las 20.',
    modalidade: 'urbano',
  },
  {
    id: 'cierre-2025', categoria: 'espetaculos', img: 'cierre-2025',
    titulo: 'Cierre 2025: entradas agotadas', subtitulo: '18 de diciembre · Teatro Mateo Booz',
    texto: 'El espectáculo de fin de 2025 en el Teatro Mateo Booz de Rosario agotó las entradas.',
  },
  {
    id: 'bandera', categoria: 'bastidores', img: 'bandera',
    titulo: 'En el salón', subtitulo: 'Danzas W · Hnas. Vega',
    texto: 'Las clases son en el salón de la escuela, con piso de madera y espejo.',
  },
];

// "Ya bailamos en": los teatros donde la escuela hizo sus cierres
export const FESTIVAIS = [
  { nome: 'Teatro Astengo', tipo: 'larga' },
  { nome: 'Teatro Mateo Booz', tipo: 'estreita' },
];

// Grupos por edad. Los valores de la cuota no están publicados: el botón lleva a WhatsApp para consultarlos.
export const PLANOS = [
  {
    id: 'chicos',
    nome: 'Chicos',
    preco: null,
    nota: 'Desde los 3 años.',
    destaque: 'Desde 3 años',
    itens: ['Preiniciación e Iniciación', 'Infantil 1, 2 y 3', 'Urbano Kids 1 y 2', 'Teatro infantil'],
  },
  {
    id: 'adol',
    nome: 'Adolescentes',
    preco: null,
    nota: 'Urbano Adol es para mayores de 14.',
    itens: ['Urbano Adolescentes (+14)', 'Español Juvenil', 'Clásico Juvenil'],
  },
  {
    id: 'adultos',
    nome: 'Adultos',
    preco: null,
    nota: 'Hasta adultos mayores.',
    itens: ['Clásico adultos', 'Español Amateur e Intermedio', 'ATR'],
  },
];
