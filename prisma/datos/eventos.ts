/**
 * Sector eventos · catálogo de unidades constructivas (UC)
 * -------------------------------------------------------------------------
 * Todo el que trabaja en una boda, un quince, un cumpleaños, un grado o un
 * evento de empresa: organizadores, banquetes, pastelería, decoración, DJ y
 * sonido, música en vivo, animación, foto y video, alquiler de mobiliario,
 * salones, personal, invitaciones y montajes empresariales.
 *
 * Lo que cambia frente a los otros sectores (se resuelve en la app):
 * - Mucho se cobra "por persona": el cliente dice una vez cuántas personas
 *   van y esa cantidad se pone sola en cada servicio con esa unidad exacta.
 * - La cita es una reunión para hablar del evento, no el evento: dura lo
 *   mismo sin importar cuántos servicios o personas elija.
 * - El descuento cuenta servicios distintos, no cantidades (100 sillas es uno).
 *
 * PRECIOS: estimados iniciales para Colombia, diciembre de 2026. Hay pocas
 * tarifas publicadas; catering, fotografía y organización se orientaron con
 * comparadores y prensa de 2026. Falta confirmarlos con proveedores.
 */
import type { UCDato } from './salud'

const FUENTE_MERCADO = 'Estimado inicial de Kotiza para eventos, Colombia, diciembre 2026 (POR CONFIRMAR)'
const FUENTE_RECARGO = 'Práctica común del mercado (estimada; revisar)'

export const sectorEventos = {
  slug: 'eventos',
  nombre: 'Eventos',
  descripcion: 'Bodas, quinces, fiestas infantiles y eventos de empresa',
  icono: 'PartyPopper',
  orden: 3,
  referencia: {
    manual: 'Para eventos son estimados iniciales: cambian mucho según la ciudad, la fecha y el nivel del servicio',
  },
}

export const especialidadesEventos = [
  { slug: 'organizacion', nombre: 'Organización de eventos', descripcion: 'Bodas, quinces y coordinación del día', icono: 'ClipboardList' },
  { slug: 'banquetes', nombre: 'Banquetes y catering', descripcion: 'Comidas, pasabocas, estaciones y bebidas', icono: 'UtensilsCrossed' },
  { slug: 'pasteleria', nombre: 'Tortas y mesa de dulces', descripcion: 'Tortas, postres y candy bar', icono: 'Cake' },
  { slug: 'decoracion', nombre: 'Decoración y flores', descripcion: 'Flores, globos, fondos y centros de mesa', icono: 'Flower2' },
  { slug: 'sonido', nombre: 'DJ, sonido e iluminación', descripcion: 'DJ, luces, pantallas y efectos', icono: 'Disc3' },
  { slug: 'musica', nombre: 'Música en vivo', descripcion: 'Mariachis, orquestas, serenatas y ceremonia', icono: 'Music' },
  { slug: 'animacion', nombre: 'Animación y recreación', descripcion: 'Fiestas infantiles, hora loca y shows', icono: 'PartyPopper' },
  { slug: 'foto-video', nombre: 'Fotografía y video', descripcion: 'Cobertura, video, dron y cabina de fotos', icono: 'Camera' },
  { slug: 'mobiliario', nombre: 'Alquiler de mobiliario', descripcion: 'Sillas, mesas, carpas, vajilla y mantelería', icono: 'Armchair' },
  { slug: 'salones', nombre: 'Salones y fincas', descripcion: 'Alquiler del lugar para el evento', icono: 'Landmark' },
  { slug: 'personal', nombre: 'Personal para eventos', descripcion: 'Meseros, bartender, protocolo y logística', icono: 'Users' },
  { slug: 'invitaciones', nombre: 'Invitaciones y recordatorios', descripcion: 'Tarjetas, invitación digital y detalles', icono: 'Gift' },
  { slug: 'empresariales', nombre: 'Eventos empresariales', descripcion: 'Refrigerios, stands, transmisión y registro', icono: 'Presentation' },
]

export const categoriasEventos = [
  { slug: 'organizacion', nombre: 'Organización', descripcion: 'Planeación y coordinación', icono: 'ClipboardList' },
  { slug: 'salones', nombre: 'Lugar', descripcion: 'Salones, fincas y salas', icono: 'Landmark' },
  { slug: 'comida', nombre: 'Comida', descripcion: 'Platos, pasabocas y estaciones', icono: 'UtensilsCrossed' },
  { slug: 'bebidas', nombre: 'Bebidas', descripcion: 'Coctelería, descorche y barra', icono: 'Wine' },
  { slug: 'pasteleria', nombre: 'Tortas y dulces', descripcion: 'Tortas, postres y mesa de dulces', icono: 'Cake' },
  { slug: 'decoracion', nombre: 'Decoración y flores', descripcion: 'Ambientación del lugar', icono: 'Flower2' },
  { slug: 'sonido', nombre: 'DJ, sonido y luces', descripcion: 'Equipos y operación', icono: 'Disc3' },
  { slug: 'musica', nombre: 'Música en vivo', descripcion: 'Músicos y agrupaciones', icono: 'Music' },
  { slug: 'animacion', nombre: 'Animación y shows', descripcion: 'Para niños y adultos', icono: 'PartyPopper' },
  { slug: 'foto-video', nombre: 'Fotografía y video', descripcion: 'El recuerdo del evento', icono: 'Camera' },
  { slug: 'mobiliario', nombre: 'Mobiliario y carpas', descripcion: 'Alquiler por evento', icono: 'Armchair' },
  { slug: 'personal', nombre: 'Personal', descripcion: 'Servicio y logística', icono: 'Users' },
  { slug: 'invitaciones', nombre: 'Invitaciones y recordatorios', descripcion: 'Antes y después del evento', icono: 'Gift' },
  { slug: 'empresariales', nombre: 'Empresariales', descripcion: 'Congresos, ferias y lanzamientos', icono: 'Presentation' },
  { slug: 'recargos', nombre: 'Ajustes', descripcion: 'Traslado, horario, temporada y descuentos', icono: 'SlidersHorizontal' },
]

const TODAS = especialidadesEventos.map((e) => e.slug)
const opcional = (l: string[]) => l.map((s) => s + '?')
/** Van con equipo o montaje hasta el lugar: el traslado viene marcado. */
const SE_TRASLADAN = ['banquetes', 'decoracion', 'sonido', 'musica', 'animacion', 'foto-video', 'mobiliario']

export const unidadesEventos: UCDato[] = [
  // ---------------- Organización ----------------
  { codigo: 'EVE-ORG-001', categoria: 'organizacion', cups: null, nombre: 'Coordinación del día del evento', resumen: 'Cronograma, proveedores y montaje durante el evento', unidad: 'por evento', precio: [1200000, 3500000, 2000000], especialidades: ['organizacion'] },
  { codigo: 'EVE-ORG-002', categoria: 'organizacion', cups: null, nombre: 'Planeación completa de boda', resumen: 'Desde el presupuesto hasta el día de la boda', unidad: 'por evento', precio: [4000000, 15000000, 7000000], especialidades: ['organizacion'] },
  { codigo: 'EVE-ORG-003', categoria: 'organizacion', cups: null, nombre: 'Organización de quince años', resumen: 'Proveedores, protocolo y coordinación', unidad: 'por evento', precio: [2000000, 6000000, 3500000], especialidades: ['organizacion'] },
  { codigo: 'EVE-ORG-004', categoria: 'organizacion', cups: null, nombre: 'Organización de fiesta familiar', resumen: 'Cumpleaños, bautizo, primera comunión o grado', unidad: 'por evento', precio: [600000, 2500000, 1200000], especialidades: ['organizacion'] },
  { codigo: 'EVE-ORG-005', categoria: 'organizacion', cups: null, nombre: 'Organización de evento empresarial', resumen: 'Logística, proveedores y agenda del evento', unidad: 'por evento', precio: [2500000, 10000000, 4500000], especialidades: ['organizacion?', 'empresariales'] },
  { codigo: 'EVE-ORG-006', categoria: 'organizacion', cups: null, nombre: 'Asesoría por horas', resumen: 'Presupuesto, ideas y lista de proveedores', unidad: 'por hora', precio: [80000, 250000, 130000], especialidades: ['organizacion'] },
  { codigo: 'EVE-ORG-007', categoria: 'organizacion', cups: null, nombre: 'Maestro de ceremonia', resumen: 'Conducción y protocolo del evento', unidad: 'por evento', precio: [350000, 1200000, 600000], especialidades: ['organizacion?', 'animacion?', 'empresariales'] },
  { codigo: 'EVE-ORG-008', categoria: 'organizacion', cups: null, nombre: 'Ceremonia simbólica', resumen: 'Oficiante, libreto y rito de la pareja', unidad: 'por ceremonia', precio: [400000, 1500000, 700000], especialidades: ['organizacion?'] },

  // ---------------- Lugar ----------------
  { codigo: 'EVE-SAL-001', categoria: 'salones', cups: null, nombre: 'Salón hasta 50 personas', resumen: 'Alquiler del lugar con mesas y sillas básicas', unidad: 'por evento', precio: [400000, 1800000, 900000], especialidades: ['salones'] },
  { codigo: 'EVE-SAL-002', categoria: 'salones', cups: null, nombre: 'Salón de 51 a 150 personas', resumen: 'Alquiler del lugar con mesas y sillas básicas', unidad: 'por evento', precio: [1200000, 5000000, 2500000], especialidades: ['salones'] },
  { codigo: 'EVE-SAL-003', categoria: 'salones', cups: null, nombre: 'Salón de más de 150 personas', resumen: 'Alquiler del lugar con mesas y sillas básicas', unidad: 'por evento', precio: [2500000, 12000000, 5000000], especialidades: ['salones'] },
  { codigo: 'EVE-SAL-004', categoria: 'salones', cups: null, nombre: 'Finca o casa campestre', resumen: 'Zonas verdes y parqueadero, por un día', unidad: 'por día', precio: [1500000, 8000000, 3500000], especialidades: ['salones'] },
  { codigo: 'EVE-SAL-005', categoria: 'salones', cups: null, nombre: 'Sala de reuniones', resumen: 'Con proyector, internet y café', unidad: 'por hora', precio: [50000, 200000, 90000], especialidades: ['salones?', 'empresariales?'] },
  { codigo: 'EVE-SAL-006', categoria: 'salones', cups: null, nombre: 'Hora adicional del lugar', resumen: 'Después del horario contratado', unidad: 'por hora', precio: [100000, 600000, 250000], especialidades: ['salones'] },
  { codigo: 'EVE-SAL-007', categoria: 'salones', cups: null, nombre: 'Aseo del lugar después del evento', resumen: 'Limpieza y recolección de basura', unidad: 'por evento', precio: [100000, 500000, 220000], especialidades: ['salones?'] },

  // ---------------- Comida ----------------
  { codigo: 'EVE-COM-001', categoria: 'comida', cups: null, nombre: 'Menú servido a la mesa', resumen: 'Entrada, plato fuerte y bebida', unidad: 'por persona', precio: [55000, 160000, 85000], especialidades: ['banquetes'] },
  { codigo: 'EVE-COM-002', categoria: 'comida', cups: null, nombre: 'Bufé', resumen: 'Dos proteínas, acompañamientos, ensalada y bebida', unidad: 'por persona', precio: [45000, 130000, 70000], especialidades: ['banquetes'] },
  { codigo: 'EVE-COM-003', categoria: 'comida', cups: null, nombre: 'Menú especial para boda', resumen: 'Pasabocas, plato fuerte, postre y servicio de mesa', unidad: 'por persona', precio: [90000, 280000, 130000], especialidades: ['banquetes'] },
  { codigo: 'EVE-COM-004', categoria: 'comida', cups: null, nombre: 'Pasabocas', resumen: 'Cinco pasabocas por persona, de sal y de dulce', unidad: 'por persona', precio: [12000, 45000, 22000], especialidades: ['banquetes'] },
  { codigo: 'EVE-COM-005', categoria: 'comida', cups: null, nombre: 'Menú infantil', resumen: 'Plato para niños con bebida', unidad: 'por persona', precio: [18000, 50000, 28000], especialidades: ['banquetes?', 'animacion?'] },
  { codigo: 'EVE-COM-006', categoria: 'comida', cups: null, nombre: 'Asado o parrillada', resumen: 'Carnes, acompañamientos y parrillero', unidad: 'por persona', precio: [40000, 110000, 60000], especialidades: ['banquetes?'] },
  { codigo: 'EVE-COM-007', categoria: 'comida', cups: null, nombre: 'Lechona o tamales', resumen: 'Porción con insulso o arepa y bebida', unidad: 'por persona', precio: [15000, 40000, 24000], especialidades: ['banquetes?'] },
  { codigo: 'EVE-COM-008', categoria: 'comida', cups: null, nombre: 'Mesa de quesos y carnes frías', resumen: 'Quesos, jamones, frutas y panes', unidad: 'por persona', precio: [15000, 55000, 28000], especialidades: ['banquetes?'] },
  { codigo: 'EVE-COM-009', categoria: 'comida', cups: null, nombre: 'Carrito de comida', resumen: 'Perros, crispetas, helados u obleas, con operario', unidad: 'por evento', precio: [250000, 900000, 450000], especialidades: ['banquetes?', 'animacion?'] },
  { codigo: 'EVE-COM-010', categoria: 'comida', cups: null, nombre: 'Desayuno o brunch', resumen: 'Bebida caliente, jugo, fruta y plato principal', unidad: 'por persona', precio: [20000, 65000, 35000], especialidades: ['banquetes?', 'empresariales?'] },
  { codigo: 'EVE-COM-011', categoria: 'comida', cups: null, nombre: 'Degustación del menú', resumen: 'Prueba de platos antes del evento', unidad: 'por pareja', precio: [80000, 300000, 150000], especialidades: ['banquetes?'] },

  // ---------------- Bebidas ----------------
  { codigo: 'EVE-BEB-001', categoria: 'bebidas', cups: null, nombre: 'Barra de cocteles', resumen: 'Bartender, insumos y tres cocteles por persona', unidad: 'por persona', precio: [25000, 80000, 42000], especialidades: ['banquetes?'] },
  { codigo: 'EVE-BEB-002', categoria: 'bebidas', cups: null, nombre: 'Barra de cocteles sin alcohol', resumen: 'Limonadas, sodas y granizados', unidad: 'por persona', precio: [10000, 35000, 18000], especialidades: ['banquetes?', 'animacion?'] },
  { codigo: 'EVE-BEB-003', categoria: 'bebidas', cups: null, nombre: 'Gaseosas, agua y hielo', resumen: 'Bebidas durante el evento', unidad: 'por persona', precio: [5000, 18000, 9000], especialidades: ['banquetes'] },
  { codigo: 'EVE-BEB-004', categoria: 'bebidas', cups: null, nombre: 'Brindis', resumen: 'Copa de vino espumoso', unidad: 'por persona', precio: [6000, 25000, 11000], especialidades: ['banquetes'] },
  { codigo: 'EVE-BEB-005', categoria: 'bebidas', cups: null, nombre: 'Descorche', resumen: 'El cliente lleva su licor', unidad: 'por botella', precio: [15000, 70000, 30000], especialidades: ['banquetes?', 'salones?'] },

  // ---------------- Tortas y dulces ----------------
  { codigo: 'EVE-PAS-001', categoria: 'pasteleria', cups: null, nombre: 'Torta decorada', resumen: 'Porción de torta con diseño a tu gusto', unidad: 'por persona', precio: [6000, 22000, 11000], especialidades: ['pasteleria', 'banquetes?'] },
  { codigo: 'EVE-PAS-002', categoria: 'pasteleria', cups: null, nombre: 'Torta de boda de varios pisos', resumen: 'Diseño, relleno y montaje en el lugar', unidad: 'por torta', precio: [450000, 2500000, 950000], especialidades: ['pasteleria'] },
  { codigo: 'EVE-PAS-003', categoria: 'pasteleria', cups: null, nombre: 'Mesa de dulces', resumen: 'Postres pequeños, galletas y dulces con decoración', unidad: 'por persona', precio: [12000, 45000, 22000], especialidades: ['pasteleria', 'decoracion?'] },
  { codigo: 'EVE-PAS-004', categoria: 'pasteleria', cups: null, nombre: 'Postre individual', resumen: 'Cheesecake, tres leches, mousse y otros', unidad: 'por persona', precio: [7000, 22000, 12000], especialidades: ['pasteleria', 'banquetes?'] },
  { codigo: 'EVE-PAS-005', categoria: 'pasteleria', cups: null, nombre: 'Cupcakes decorados', resumen: 'Con el tema de la fiesta', unidad: 'por docena', precio: [50000, 130000, 80000], especialidades: ['pasteleria'] },
  { codigo: 'EVE-PAS-006', categoria: 'pasteleria', cups: null, nombre: 'Galletas personalizadas', resumen: 'Con nombre, fecha o figura', unidad: 'por docena', precio: [45000, 120000, 72000], especialidades: ['pasteleria?', 'invitaciones?'] },
  { codigo: 'EVE-PAS-007', categoria: 'pasteleria', cups: null, nombre: 'Fuente de chocolate', resumen: 'Con frutas, masmelos y operario', unidad: 'por evento', precio: [250000, 700000, 420000], especialidades: ['pasteleria?', 'banquetes?'] },

  // ---------------- Decoración ----------------
  { codigo: 'EVE-DEC-001', categoria: 'decoracion', cups: null, nombre: 'Decoración de fiesta infantil', resumen: 'Fondo, globos, mesa principal y tema elegido', unidad: 'por evento', precio: [350000, 1500000, 700000], especialidades: ['decoracion', 'animacion?'] },
  { codigo: 'EVE-DEC-002', categoria: 'decoracion', cups: null, nombre: 'Decoración completa de salón', resumen: 'Mesa principal, telas, flores y ambientación', unidad: 'por evento', precio: [1500000, 9000000, 3500000], especialidades: ['decoracion'] },
  { codigo: 'EVE-DEC-003', categoria: 'decoracion', cups: null, nombre: 'Decoración de ceremonia', resumen: 'Altar o arco, camino y bancas', unidad: 'por evento', precio: [700000, 4000000, 1600000], especialidades: ['decoracion'] },
  { codigo: 'EVE-DEC-004', categoria: 'decoracion', cups: null, nombre: 'Centro de mesa', resumen: 'Con flores naturales y base', unidad: 'por mesa', precio: [35000, 180000, 75000], especialidades: ['decoracion'] },
  { codigo: 'EVE-DEC-005', categoria: 'decoracion', cups: null, nombre: 'Arco de globos', resumen: 'Orgánico, en los colores del evento', unidad: 'por metro', precio: [50000, 150000, 85000], especialidades: ['decoracion', 'animacion?'] },
  { codigo: 'EVE-DEC-006', categoria: 'decoracion', cups: null, nombre: 'Ramo de novia', resumen: 'Flores naturales y botón para el novio', unidad: 'por ramo', precio: [120000, 500000, 230000], especialidades: ['decoracion'] },
  { codigo: 'EVE-DEC-007', categoria: 'decoracion', cups: null, nombre: 'Fondo para fotos', resumen: 'Panel o telón con nombre y flores', unidad: 'por fondo', precio: [180000, 900000, 380000], especialidades: ['decoracion?', 'empresariales?'] },
  { codigo: 'EVE-DEC-008', categoria: 'decoracion', cups: null, nombre: 'Letrero luminoso', resumen: 'Nombre o frase en neón, alquiler', unidad: 'por letrero', precio: [80000, 350000, 160000], especialidades: ['decoracion?'] },
  { codigo: 'EVE-DEC-009', categoria: 'decoracion', cups: null, nombre: 'Decoración de carro', resumen: 'Flores y cintas para la llegada', unidad: 'por vehículo', precio: [80000, 300000, 150000], especialidades: ['decoracion?'] },

  // ---------------- DJ, sonido y luces ----------------
  { codigo: 'EVE-SON-001', categoria: 'sonido', cups: null, nombre: 'DJ con sonido y luces', resumen: 'Hasta 100 personas, cinco horas', unidad: 'por evento', precio: [600000, 2500000, 1200000], especialidades: ['sonido'] },
  { codigo: 'EVE-SON-002', categoria: 'sonido', cups: null, nombre: 'DJ con sonido y luces para evento grande', resumen: 'Más de 100 personas, cinco horas', unidad: 'por evento', precio: [1200000, 5000000, 2200000], especialidades: ['sonido'] },
  { codigo: 'EVE-SON-003', categoria: 'sonido', cups: null, nombre: 'Hora adicional de DJ', resumen: 'Después del horario contratado', unidad: 'por hora', precio: [80000, 350000, 160000], especialidades: ['sonido'] },
  { codigo: 'EVE-SON-004', categoria: 'sonido', cups: null, nombre: 'Alquiler de sonido con micrófono', resumen: 'Dos cabinas, consola y micrófono inalámbrico', unidad: 'por evento', precio: [200000, 800000, 380000], especialidades: ['sonido', 'empresariales?'] },
  { codigo: 'EVE-SON-005', categoria: 'sonido', cups: null, nombre: 'Iluminación decorativa', resumen: 'Luces de color para paredes, árboles y mesas', unidad: 'por evento', precio: [250000, 1500000, 600000], especialidades: ['sonido?', 'decoracion?'] },
  { codigo: 'EVE-SON-006', categoria: 'sonido', cups: null, nombre: 'Pista de baile iluminada', resumen: 'Montaje y desmontaje', unidad: 'por m²', precio: [35000, 120000, 65000], especialidades: ['sonido?', 'mobiliario?'] },
  { codigo: 'EVE-SON-007', categoria: 'sonido', cups: null, nombre: 'Pantalla led', resumen: 'Con operador y montaje', unidad: 'por m²', precio: [120000, 400000, 220000], especialidades: ['sonido?', 'empresariales'] },
  { codigo: 'EVE-SON-008', categoria: 'sonido', cups: null, nombre: 'Humo bajo para el primer baile', resumen: 'Efecto de nube en la pista', unidad: 'por evento', precio: [150000, 500000, 280000], especialidades: ['sonido?'] },
  { codigo: 'EVE-SON-009', categoria: 'sonido', cups: null, nombre: 'Chispas frías', resumen: 'Dos máquinas para entrada, baile o brindis', unidad: 'por evento', precio: [200000, 700000, 380000], especialidades: ['sonido?'] },
  { codigo: 'EVE-SON-010', categoria: 'sonido', cups: null, nombre: 'Tarima', resumen: 'Módulos con faldón y escalera', unidad: 'por m²', precio: [25000, 90000, 45000], especialidades: ['sonido?', 'mobiliario?', 'empresariales?'] },
  { codigo: 'EVE-SON-011', categoria: 'sonido', cups: null, nombre: 'Planta eléctrica', resumen: 'Para fincas o sitios al aire libre', unidad: 'por día', precio: [300000, 1200000, 600000], especialidades: ['sonido?', 'mobiliario?'] },

  // ---------------- Música en vivo ----------------
  { codigo: 'EVE-MUS-001', categoria: 'musica', cups: null, nombre: 'Serenata con mariachi', resumen: 'Unas siete canciones', unidad: 'por serenata', precio: [250000, 900000, 450000], especialidades: ['musica'] },
  { codigo: 'EVE-MUS-002', categoria: 'musica', cups: null, nombre: 'Trío o cuarteto', resumen: 'Boleros, cuerdas o jazz, por una hora', unidad: 'por hora', precio: [300000, 1000000, 550000], especialidades: ['musica'] },
  { codigo: 'EVE-MUS-003', categoria: 'musica', cups: null, nombre: 'Música para la ceremonia', resumen: 'Voz con piano, violín o guitarra', unidad: 'por ceremonia', precio: [350000, 1300000, 650000], especialidades: ['musica'] },
  { codigo: 'EVE-MUS-004', categoria: 'musica', cups: null, nombre: 'Orquesta o grupo de baile', resumen: 'Dos tandas con sonido propio', unidad: 'por evento', precio: [2500000, 12000000, 5000000], especialidades: ['musica'] },
  { codigo: 'EVE-MUS-005', categoria: 'musica', cups: null, nombre: 'Conjunto vallenato', resumen: 'Una tanda de cuarenta y cinco minutos', unidad: 'por tanda', precio: [500000, 2500000, 1000000], especialidades: ['musica?'] },
  { codigo: 'EVE-MUS-006', categoria: 'musica', cups: null, nombre: 'Papayera o chirimía', resumen: 'Recorrido y animación por una hora', unidad: 'por hora', precio: [400000, 1300000, 700000], especialidades: ['musica?', 'animacion?'] },
  { codigo: 'EVE-MUS-007', categoria: 'musica', cups: null, nombre: 'Saxofonista o violinista', resumen: 'Para el coctel o la cena', unidad: 'por hora', precio: [200000, 700000, 350000], especialidades: ['musica'] },

  // ---------------- Animación ----------------
  { codigo: 'EVE-ANI-001', categoria: 'animacion', cups: null, nombre: 'Recreación infantil', resumen: 'Dos recreadores, juegos y concursos por tres horas', unidad: 'por evento', precio: [250000, 800000, 420000], especialidades: ['animacion'] },
  { codigo: 'EVE-ANI-002', categoria: 'animacion', cups: null, nombre: 'Hora loca', resumen: 'Animadores, disfraces y accesorios', unidad: 'por evento', precio: [350000, 1500000, 700000], especialidades: ['animacion', 'sonido?'] },
  { codigo: 'EVE-ANI-003', categoria: 'animacion', cups: null, nombre: 'Show de magia o payasos', resumen: 'Presentación de cuarenta minutos', unidad: 'por show', precio: [200000, 800000, 380000], especialidades: ['animacion'] },
  { codigo: 'EVE-ANI-004', categoria: 'animacion', cups: null, nombre: 'Títeres o cuentería', resumen: 'Presentación de cuarenta minutos', unidad: 'por show', precio: [200000, 700000, 350000], especialidades: ['animacion?'] },
  { codigo: 'EVE-ANI-005', categoria: 'animacion', cups: null, nombre: 'Personaje disfrazado', resumen: 'Visita con fotos y baile', unidad: 'por personaje', precio: [100000, 350000, 180000], especialidades: ['animacion'] },
  { codigo: 'EVE-ANI-006', categoria: 'animacion', cups: null, nombre: 'Pintucaritas y globoflexia', resumen: 'Una persona atiende a los niños', unidad: 'por hora', precio: [60000, 180000, 100000], especialidades: ['animacion'] },
  { codigo: 'EVE-ANI-007', categoria: 'animacion', cups: null, nombre: 'Inflable', resumen: 'Montaje y un operario que cuida', unidad: 'por día', precio: [150000, 600000, 280000], especialidades: ['animacion'] },
  { codigo: 'EVE-ANI-008', categoria: 'animacion', cups: null, nombre: 'Piñata con dulces', resumen: 'Con el tema de la fiesta', unidad: 'por piñata', precio: [80000, 300000, 150000], especialidades: ['animacion?'] },
  { codigo: 'EVE-ANI-009', categoria: 'animacion', cups: null, nombre: 'Show de baile', resumen: 'Pareja o grupo, dos presentaciones', unidad: 'por show', precio: [400000, 2000000, 850000], especialidades: ['animacion?'] },
  { codigo: 'EVE-ANI-010', categoria: 'animacion', cups: null, nombre: 'Chiva rumbera', resumen: 'Recorrido con música y conductor', unidad: 'por hora', precio: [200000, 600000, 350000], especialidades: ['animacion?'] },

  // ---------------- Foto y video ----------------
  { codigo: 'EVE-FOT-001', categoria: 'foto-video', cups: null, nombre: 'Fotografía de boda', resumen: 'Ceremonia y fiesta, fotos editadas en digital', unidad: 'por evento', precio: [2000000, 10000000, 3800000], especialidades: ['foto-video'] },
  { codigo: 'EVE-FOT-002', categoria: 'foto-video', cups: null, nombre: 'Fotografía de evento social', resumen: 'Cumpleaños, quince o grado, cuatro horas', unidad: 'por evento', precio: [450000, 2200000, 950000], especialidades: ['foto-video'] },
  { codigo: 'EVE-FOT-003', categoria: 'foto-video', cups: null, nombre: 'Fotografía por hora', resumen: 'Cobertura con fotos editadas', unidad: 'por hora', precio: [100000, 400000, 200000], especialidades: ['foto-video', 'empresariales?'] },
  { codigo: 'EVE-FOT-004', categoria: 'foto-video', cups: null, nombre: 'Video del evento', resumen: 'Resumen editado de tres a cinco minutos', unidad: 'por evento', precio: [900000, 7000000, 2300000], especialidades: ['foto-video', 'empresariales?'] },
  { codigo: 'EVE-FOT-005', categoria: 'foto-video', cups: null, nombre: 'Tomas con dron', resumen: 'Piloto y video aéreo, donde esté permitido volar', unidad: 'por evento', precio: [250000, 1000000, 480000], especialidades: ['foto-video?'] },
  { codigo: 'EVE-FOT-006', categoria: 'foto-video', cups: null, nombre: 'Sesión de fotos antes del evento', resumen: 'Preboda, quinceañera o familia', unidad: 'por sesión', precio: [250000, 1300000, 550000], especialidades: ['foto-video'] },
  { codigo: 'EVE-FOT-007', categoria: 'foto-video', cups: null, nombre: 'Álbum impreso', resumen: 'Diseño e impresión de alta calidad', unidad: 'por álbum', precio: [300000, 1300000, 600000], especialidades: ['foto-video?'] },
  { codigo: 'EVE-FOT-008', categoria: 'foto-video', cups: null, nombre: 'Cabina de fotos', resumen: 'Fotos impresas al momento, tres horas', unidad: 'por evento', precio: [400000, 1500000, 750000], especialidades: ['foto-video?', 'animacion?'] },
  { codigo: 'EVE-FOT-009', categoria: 'foto-video', cups: null, nombre: 'Video 360', resumen: 'Plataforma, luces y operario, dos horas', unidad: 'por evento', precio: [350000, 1300000, 650000], especialidades: ['foto-video?', 'animacion?'] },

  // ---------------- Mobiliario ----------------
  { codigo: 'EVE-MOB-001', categoria: 'mobiliario', cups: null, nombre: 'Silla Tiffany', resumen: 'Con cojín, alquiler por evento', unidad: 'por silla', precio: [4000, 14000, 7500], especialidades: ['mobiliario'] },
  { codigo: 'EVE-MOB-002', categoria: 'mobiliario', cups: null, nombre: 'Silla plástica', resumen: 'Alquiler por evento', unidad: 'por silla', precio: [800, 3500, 1800], especialidades: ['mobiliario'] },
  { codigo: 'EVE-MOB-003', categoria: 'mobiliario', cups: null, nombre: 'Mesa con mantel', resumen: 'Redonda o rectangular, de ocho a diez puestos', unidad: 'por mesa', precio: [15000, 60000, 30000], especialidades: ['mobiliario'] },
  { codigo: 'EVE-MOB-004', categoria: 'mobiliario', cups: null, nombre: 'Mesa alta tipo coctel', resumen: 'Con funda o vestido', unidad: 'por mesa', precio: [18000, 60000, 32000], especialidades: ['mobiliario'] },
  { codigo: 'EVE-MOB-005', categoria: 'mobiliario', cups: null, nombre: 'Sala lounge', resumen: 'Sofá, puffs y mesa de centro', unidad: 'por sala', precio: [150000, 700000, 330000], especialidades: ['mobiliario?'] },
  { codigo: 'EVE-MOB-006', categoria: 'mobiliario', cups: null, nombre: 'Vajilla, copas y cubiertos', resumen: 'Puesto completo, entregado limpio', unidad: 'por persona', precio: [4000, 18000, 8500], especialidades: ['mobiliario', 'banquetes?'] },
  { codigo: 'EVE-MOB-007', categoria: 'mobiliario', cups: null, nombre: 'Mantelería y servilletas', resumen: 'Mantel, tapa y servilletas de tela', unidad: 'por mesa', precio: [12000, 50000, 25000], especialidades: ['mobiliario', 'banquetes?'] },
  { codigo: 'EVE-MOB-008', categoria: 'mobiliario', cups: null, nombre: 'Carpa', resumen: 'Montaje y desmontaje incluidos', unidad: 'por m²', precio: [10000, 45000, 20000], especialidades: ['mobiliario'] },
  { codigo: 'EVE-MOB-009', categoria: 'mobiliario', cups: null, nombre: 'Calentador de ambiente', resumen: 'A gas, para exteriores', unidad: 'por equipo', precio: [70000, 220000, 120000], especialidades: ['mobiliario?'] },
  { codigo: 'EVE-MOB-010', categoria: 'mobiliario', cups: null, nombre: 'Baño portátil', resumen: 'Con aseo y transporte', unidad: 'por unidad', precio: [150000, 500000, 260000], especialidades: ['mobiliario?'] },
  { codigo: 'EVE-MOB-011', categoria: 'mobiliario', cups: null, nombre: 'Montaje y desmontaje', resumen: 'Personal para armar y recoger', unidad: 'por evento', precio: [120000, 800000, 300000], especialidades: ['mobiliario', 'decoracion?'] },

  // ---------------- Personal ----------------
  { codigo: 'EVE-PER-001', categoria: 'personal', cups: null, nombre: 'Mesero', resumen: 'Turno de ocho horas, uno por cada 15 a 20 personas', unidad: 'por turno', precio: [90000, 220000, 140000], especialidades: ['personal', 'banquetes'] },
  { codigo: 'EVE-PER-002', categoria: 'personal', cups: null, nombre: 'Bartender', resumen: 'Turno de ocho horas; el licor va aparte', unidad: 'por turno', precio: [120000, 350000, 200000], especialidades: ['personal', 'banquetes?'] },
  { codigo: 'EVE-PER-003', categoria: 'personal', cups: null, nombre: 'Capitán de meseros', resumen: 'Dirige el servicio durante el evento', unidad: 'por turno', precio: [150000, 380000, 230000], especialidades: ['personal?', 'banquetes?'] },
  { codigo: 'EVE-PER-004', categoria: 'personal', cups: null, nombre: 'Protocolo', resumen: 'Recibe, registra y ubica a los invitados', unidad: 'por turno', precio: [100000, 300000, 170000], especialidades: ['personal', 'empresariales'] },
  { codigo: 'EVE-PER-005', categoria: 'personal', cups: null, nombre: 'Persona de logística', resumen: 'Montaje, apoyo y orden', unidad: 'por turno', precio: [80000, 190000, 125000], especialidades: ['personal', 'empresariales?'] },
  { codigo: 'EVE-PER-006', categoria: 'personal', cups: null, nombre: 'Niñera para el evento', resumen: 'Cuida a los niños en una zona aparte', unidad: 'por hora', precio: [20000, 60000, 33000], especialidades: ['personal?', 'animacion?'] },
  { codigo: 'EVE-PER-007', categoria: 'personal', cups: null, nombre: 'Cocinero o parrillero', resumen: 'Turno de ocho horas', unidad: 'por turno', precio: [130000, 380000, 220000], especialidades: ['personal?', 'banquetes?'] },
  { codigo: 'EVE-PER-008', categoria: 'personal', cups: null, nombre: 'Aseo durante el evento', resumen: 'Baños y zonas comunes', unidad: 'por turno', precio: [80000, 180000, 120000], especialidades: ['personal'] },

  // ---------------- Invitaciones y recordatorios ----------------
  { codigo: 'EVE-INV-001', categoria: 'invitaciones', cups: null, nombre: 'Invitación digital', resumen: 'Página con mapa, cuenta regresiva y confirmación', unidad: 'por evento', precio: [60000, 400000, 150000], especialidades: ['invitaciones', 'organizacion?'] },
  { codigo: 'EVE-INV-002', categoria: 'invitaciones', cups: null, nombre: 'Tarjeta de invitación impresa', resumen: 'Diseño, impresión y sobre', unidad: 'por tarjeta', precio: [4000, 25000, 9500], especialidades: ['invitaciones'] },
  { codigo: 'EVE-INV-003', categoria: 'invitaciones', cups: null, nombre: 'Recordatorio para invitados', resumen: 'Detalle con nombre y fecha', unidad: 'por persona', precio: [4000, 25000, 9000], especialidades: ['invitaciones'] },
  { codigo: 'EVE-INV-004', categoria: 'invitaciones', cups: null, nombre: 'Sorpresa para niños', resumen: 'Bolsa con dulces y juguete', unidad: 'por niño', precio: [8000, 30000, 15000], especialidades: ['invitaciones?', 'animacion?'] },
  { codigo: 'EVE-INV-005', categoria: 'invitaciones', cups: null, nombre: 'Papelería de mesa', resumen: 'Menú, número y tarjetas con nombres', unidad: 'por mesa', precio: [12000, 50000, 25000], especialidades: ['invitaciones'] },
  { codigo: 'EVE-INV-006', categoria: 'invitaciones', cups: null, nombre: 'Letrero de bienvenida', resumen: 'Con nombres y fecha, en caballete', unidad: 'por letrero', precio: [70000, 320000, 150000], especialidades: ['invitaciones', 'decoracion?'] },

  // ---------------- Empresariales ----------------
  { codigo: 'EVE-EMP-001', categoria: 'empresariales', cups: null, nombre: 'Refrigerio', resumen: 'Bebida y producto de sal o de dulce', unidad: 'por persona', precio: [8000, 28000, 14000], especialidades: ['empresariales', 'banquetes?'] },
  { codigo: 'EVE-EMP-002', categoria: 'empresariales', cups: null, nombre: 'Estación de café', resumen: 'Café, aromática y agua toda la jornada', unidad: 'por persona', precio: [5000, 18000, 9000], especialidades: ['empresariales', 'banquetes?'] },
  { codigo: 'EVE-EMP-003', categoria: 'empresariales', cups: null, nombre: 'Almuerzo empresarial', resumen: 'Plato, bebida y postre', unidad: 'por persona', precio: [22000, 70000, 36000], especialidades: ['empresariales', 'banquetes?'] },
  { codigo: 'EVE-EMP-004', categoria: 'empresariales', cups: null, nombre: 'Transmisión en vivo', resumen: 'Dos cámaras, sonido y operador', unidad: 'por jornada', precio: [900000, 4500000, 1900000], especialidades: ['empresariales', 'foto-video?'] },
  { codigo: 'EVE-EMP-005', categoria: 'empresariales', cups: null, nombre: 'Stand para feria', resumen: 'Diseño, montaje y desmontaje', unidad: 'por m²', precio: [250000, 1000000, 480000], especialidades: ['empresariales?'] },
  { codigo: 'EVE-EMP-006', categoria: 'empresariales', cups: null, nombre: 'Proyector con telón', resumen: 'Con instalación y cables', unidad: 'por día', precio: [100000, 350000, 190000], especialidades: ['empresariales', 'sonido?'] },
  { codigo: 'EVE-EMP-007', categoria: 'empresariales', cups: null, nombre: 'Escarapela y registro', resumen: 'Credencial con cinta y lista de asistencia', unidad: 'por persona', precio: [3500, 16000, 7500], especialidades: ['empresariales'] },
  { codigo: 'EVE-EMP-008', categoria: 'empresariales', cups: null, nombre: 'Interpretación simultánea', resumen: 'Dos intérpretes y cabina', unidad: 'por jornada', precio: [1800000, 6000000, 3200000], especialidades: ['empresariales?'] },

  // ---------------- Ajustes ----------------
  { codigo: 'EVE-REC-001', categoria: 'recargos', cups: null, nombre: 'Evento fuera de la ciudad', resumen: 'Traslado del equipo a fincas o municipios cercanos', unidad: 'por evento', precio: [80000, 600000, 200000], especialidades: TODAS.map((s) => (SE_TRASLADAN.includes(s) ? s : s + '?')), tipo: 'RECARGO' },
  { codigo: 'EVE-REC-002', categoria: 'recargos', cups: null, nombre: 'Temporada alta o festivo', resumen: 'Diciembre, puentes y festivos', unidad: 'sobre el total', precio: [10, 30, 15], especialidades: opcional(TODAS), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'EVE-REC-003', categoria: 'recargos', cups: null, nombre: 'Evento en menos de 15 días', resumen: 'Preparación con poco tiempo', unidad: 'sobre el total', precio: [10, 35, 20], especialidades: opcional(TODAS), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'EVE-REC-004', categoria: 'recargos', cups: null, nombre: 'Termina después de la medianoche', resumen: 'Personal y equipos en horario de madrugada', unidad: 'sobre el total', precio: [5, 25, 10], especialidades: opcional(TODAS), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'EVE-REC-005', categoria: 'recargos', cups: null, nombre: 'Descuento por varios servicios', resumen: 'Cuando el cliente contrata tres o más', unidad: 'sobre el total', precio: [-20, -5, -10], especialidades: opcional(TODAS), tipo: 'RECARGO', modo: 'PORCENTAJE' },
]

export const FUENTES_EVENTOS = { FUENTE_MERCADO, FUENTE_RECARGO }
