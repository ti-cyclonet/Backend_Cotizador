/**
 * Sector belleza y estética · catálogo de unidades constructivas (UC)
 * -------------------------------------------------------------------------
 * Peluquerías, barberías, uñas, trenzas, pestañas y cejas, micropigmentación,
 * maquillaje, depilación, tratamientos faciales y corporales, masajes y spa.
 *
 * Cómo está armado:
 * - Todo trae duración: aquí la agenda manda, y un balayage no dura lo de un corte.
 * - En cabello el precio cambia con el largo: por eso va corto y largo aparte.
 * - Los tratamientos van "por sesión": el cliente puede cotizar varias, se
 *   agenda una a la vez y desde tres aplica el descuento.
 *
 * QUÉ NO ESTÁ, a propósito: toxina botulínica, ácido hialurónico, mesoterapia,
 * hilos, plasma ni nada con inyecciones o agujas para rejuvenecer. Los centros
 * de estética no pueden hacer procedimientos invasivos ni actos reservados a
 * profesionales de la salud (Ley 711 de 2001 y Resolución 2263 de 2004).
 *
 * PRECIOS: estimados iniciales para Colombia, diciembre de 2026. Cabello,
 * barbería, uñas, pestañas, maquillaje, limpieza facial y masajes se orientaron
 * con tarifas publicadas por salones y comparadores; el resto es estimación.
 * Falta confirmarlos con negocios del sector.
 */
import type { UCDato } from './salud'

const FUENTE_MERCADO = 'Estimado inicial de Kotiza para belleza, Colombia, diciembre 2026 (POR CONFIRMAR)'
const FUENTE_RECARGO = 'Práctica común del mercado (estimada; revisar)'

export const sectorBelleza = {
  slug: 'belleza',
  nombre: 'Belleza y estética',
  descripcion: 'Peluquerías, barberías, uñas, maquillaje, estética y spa',
  icono: 'Sparkles',
  orden: 4,
  referencia: {
    manual: 'Para belleza son estimados iniciales: cambian según la ciudad, el producto y el largo del cabello',
  },
}

export const especialidadesBelleza = [
  { slug: 'peluqueria', nombre: 'Peluquería', descripcion: 'Corte, color, alisados y peinados', icono: 'Scissors' },
  { slug: 'barberia', nombre: 'Barbería', descripcion: 'Corte, barba y cuidado de caballero', icono: 'UserRound' },
  { slug: 'unas', nombre: 'Uñas', descripcion: 'Manicure, pedicure, acrílico y gel', icono: 'Hand' },
  { slug: 'trenzas', nombre: 'Trenzas y extensiones', descripcion: 'Trenzas, rastas y extensiones de cabello', icono: 'Waves' },
  { slug: 'pestanas-cejas', nombre: 'Pestañas y cejas', descripcion: 'Extensiones, lifting y diseño', icono: 'Eye' },
  { slug: 'micropigmentacion', nombre: 'Maquillaje permanente', descripcion: 'Micropigmentación de cejas, labios y ojos', icono: 'PenTool' },
  { slug: 'maquillaje', nombre: 'Maquillaje', descripcion: 'Social, artístico y clases', icono: 'Palette' },
  { slug: 'novias', nombre: 'Novias y quinceañeras', descripcion: 'Paquetes, pruebas y acompañantes', icono: 'Gem' },
  { slug: 'depilacion', nombre: 'Depilación', descripcion: 'Cera, hilo y láser', icono: 'Feather' },
  { slug: 'facial', nombre: 'Tratamientos faciales', descripcion: 'Limpiezas, hidratación y cuidado de la piel', icono: 'Smile' },
  { slug: 'corporal', nombre: 'Tratamientos corporales', descripcion: 'Reductores, moldeadores y bronceado', icono: 'Sparkles' },
  { slug: 'spa', nombre: 'Masajes y spa', descripcion: 'Relajación, piedras calientes y planes', icono: 'Flower2' },
]

export const categoriasBelleza = [
  { slug: 'cabello', nombre: 'Corte y peinado', descripcion: 'Cortes, cepillados y trenzas', icono: 'Scissors' },
  { slug: 'color', nombre: 'Color', descripcion: 'Tintes, mechas y balayage', icono: 'Palette' },
  { slug: 'tratamientos', nombre: 'Tratamientos capilares', descripcion: 'Alisados, hidratación y extensiones', icono: 'Droplet' },
  { slug: 'barberia', nombre: 'Barbería', descripcion: 'Corte y barba', icono: 'UserRound' },
  { slug: 'unas', nombre: 'Uñas', descripcion: 'Manos y pies', icono: 'Hand' },
  { slug: 'pestanas-cejas', nombre: 'Pestañas y cejas', descripcion: 'Mirada y diseño', icono: 'Eye' },
  { slug: 'micropigmentacion', nombre: 'Maquillaje permanente', descripcion: 'Micropigmentación de cejas, labios y ojos', icono: 'PenTool' },
  { slug: 'maquillaje', nombre: 'Maquillaje', descripcion: 'Social, novias y artístico', icono: 'Brush' },
  { slug: 'depilacion', nombre: 'Depilación', descripcion: 'Cera, hilo y láser', icono: 'Feather' },
  { slug: 'facial', nombre: 'Tratamientos faciales', descripcion: 'Cuidado de la piel', icono: 'Smile' },
  { slug: 'corporal', nombre: 'Tratamientos corporales', descripcion: 'Por sesión y por zona', icono: 'Sparkles' },
  { slug: 'spa', nombre: 'Masajes y spa', descripcion: 'Relajación y planes', icono: 'Flower2' },
  { slug: 'recargos', nombre: 'Ajustes', descripcion: 'Domicilio, horario y descuentos', icono: 'SlidersHorizontal' },
]

const TODAS = especialidadesBelleza.map((e) => e.slug)
const opcional = (l: string[]) => l.map((s) => s + '?')

export const unidadesBelleza: UCDato[] = [
  // ---------------- Corte y peinado ----------------
  { codigo: 'BEL-CAB-001', categoria: 'cabello', cups: null, nombre: 'Corte de dama', resumen: 'Lavado, corte y secado', unidad: 'por persona', precio: [30000, 120000, 55000], especialidades: ['peluqueria'], duracionMin: 60 },
  { codigo: 'BEL-CAB-002', categoria: 'cabello', cups: null, nombre: 'Corte de caballero en salón', resumen: 'Lavado, corte y peinado', unidad: 'por persona', precio: [18000, 60000, 30000], especialidades: ['peluqueria'], duracionMin: 40 },
  { codigo: 'BEL-CAB-003', categoria: 'cabello', cups: null, nombre: 'Corte infantil', resumen: 'Para niñas y niños hasta los 12 años', unidad: 'por persona', precio: [15000, 45000, 25000], especialidades: ['peluqueria', 'barberia'], duracionMin: 30 },
  { codigo: 'BEL-CAB-004', categoria: 'cabello', cups: null, nombre: 'Corte de flequillo o puntas', resumen: 'Retoque rápido del corte', unidad: 'por persona', precio: [10000, 40000, 20000], especialidades: ['peluqueria'], duracionMin: 20 },
  { codigo: 'BEL-CAB-005', categoria: 'cabello', cups: null, nombre: 'Lavado y cepillado, cabello corto', resumen: 'Hasta los hombros', unidad: 'por persona', precio: [20000, 50000, 30000], especialidades: ['peluqueria'], duracionMin: 40 },
  { codigo: 'BEL-CAB-006', categoria: 'cabello', cups: null, nombre: 'Lavado y cepillado, cabello largo', resumen: 'Debajo de los hombros', unidad: 'por persona', precio: [30000, 80000, 45000], especialidades: ['peluqueria'], duracionMin: 60 },
  { codigo: 'BEL-CAB-007', categoria: 'cabello', cups: null, nombre: 'Planchado u ondas', resumen: 'Con plancha, pinza o rizador', unidad: 'por persona', precio: [25000, 80000, 40000], especialidades: ['peluqueria'], duracionMin: 45 },
  { codigo: 'BEL-CAB-008', categoria: 'cabello', cups: null, nombre: 'Peinado para evento', resumen: 'Recogido, semirrecogido u ondas', unidad: 'por persona', precio: [50000, 200000, 90000], especialidades: ['peluqueria', 'maquillaje?', 'novias?'], duracionMin: 60 },
  { codigo: 'BEL-CAB-009', categoria: 'cabello', cups: null, nombre: 'Trenzas sencillas', resumen: 'Una o dos trenzas pegadas', unidad: 'por persona', precio: [15000, 60000, 30000], especialidades: ['peluqueria?', 'trenzas'], duracionMin: 30 },
  { codigo: 'BEL-CAB-010', categoria: 'cabello', cups: null, nombre: 'Trenzas en toda la cabeza', resumen: 'Trenzas pegadas, sin extensiones', unidad: 'por persona', precio: [50000, 180000, 90000], especialidades: ['trenzas'], duracionMin: 120 },
  { codigo: 'BEL-CAB-011', categoria: 'cabello', cups: null, nombre: 'Trenzas africanas con extensiones', resumen: 'Box braids; incluye la fibra', unidad: 'por persona', precio: [150000, 450000, 250000], especialidades: ['trenzas'], duracionMin: 300 },
  { codigo: 'BEL-CAB-012', categoria: 'cabello', cups: null, nombre: 'Retiro de trenzas', resumen: 'Sin maltratar el cabello, con lavado', unidad: 'por persona', precio: [30000, 120000, 60000], especialidades: ['trenzas'], duracionMin: 90 },
  { codigo: 'BEL-CAB-013', categoria: 'cabello', cups: null, nombre: 'Rastas o dreadlocks', resumen: 'Montaje en cabello natural', unidad: 'por persona', precio: [200000, 700000, 380000], especialidades: ['trenzas?'], duracionMin: 300 },
  { codigo: 'BEL-CAB-014', categoria: 'cabello', cups: null, nombre: 'Mantenimiento de rastas', resumen: 'Raíz y arreglo de puntas', unidad: 'por persona', precio: [60000, 250000, 120000], especialidades: ['trenzas?'], duracionMin: 120 },

  // ---------------- Color ----------------
  { codigo: 'BEL-COL-001', categoria: 'color', cups: null, nombre: 'Tinte de raíz', resumen: 'Retoque del crecimiento hasta 3 cm', unidad: 'por persona', precio: [50000, 180000, 90000], especialidades: ['peluqueria'], duracionMin: 90 },
  { codigo: 'BEL-COL-002', categoria: 'color', cups: null, nombre: 'Tinte completo, cabello corto', resumen: 'Un solo tono, hasta los hombros', unidad: 'por persona', precio: [70000, 250000, 130000], especialidades: ['peluqueria'], duracionMin: 120 },
  { codigo: 'BEL-COL-003', categoria: 'color', cups: null, nombre: 'Tinte completo, cabello largo', resumen: 'Un solo tono, debajo de los hombros', unidad: 'por persona', precio: [110000, 400000, 200000], especialidades: ['peluqueria'], duracionMin: 150 },
  { codigo: 'BEL-COL-004', categoria: 'color', cups: null, nombre: 'Mechas o iluminaciones', resumen: 'Con gorro o papel, y matiz', unidad: 'por persona', precio: [150000, 600000, 280000], especialidades: ['peluqueria'], duracionMin: 180 },
  { codigo: 'BEL-COL-005', categoria: 'color', cups: null, nombre: 'Balayage, cabello corto o medio', resumen: 'Decoloración a mano alzada y matiz', unidad: 'por persona', precio: [200000, 600000, 350000], especialidades: ['peluqueria'], duracionMin: 240 },
  { codigo: 'BEL-COL-006', categoria: 'color', cups: null, nombre: 'Balayage, cabello largo', resumen: 'Decoloración a mano alzada y matiz', unidad: 'por persona', precio: [300000, 900000, 480000], especialidades: ['peluqueria'], duracionMin: 300 },
  { codigo: 'BEL-COL-007', categoria: 'color', cups: null, nombre: 'Matiz o baño de color', resumen: 'Neutraliza tonos y da brillo', unidad: 'por persona', precio: [50000, 180000, 90000], especialidades: ['peluqueria'], duracionMin: 60 },
  { codigo: 'BEL-COL-008', categoria: 'color', cups: null, nombre: 'Corrección de color', resumen: 'Se confirma después de ver el cabello', unidad: 'por persona', precio: [250000, 1200000, 500000], especialidades: ['peluqueria?'], duracionMin: 300 },
  { codigo: 'BEL-COL-009', categoria: 'color', cups: null, nombre: 'Color fantasía', resumen: 'Decoloración y tono de color vivo', unidad: 'por persona', precio: [180000, 700000, 350000], especialidades: ['peluqueria?'], duracionMin: 240 },

  // ---------------- Tratamientos capilares ----------------
  { codigo: 'BEL-TRA-001', categoria: 'tratamientos', cups: null, nombre: 'Keratina, cabello corto', resumen: 'Alisado progresivo, hasta los hombros', unidad: 'por persona', precio: [120000, 350000, 200000], especialidades: ['peluqueria'], duracionMin: 150 },
  { codigo: 'BEL-TRA-002', categoria: 'tratamientos', cups: null, nombre: 'Keratina, cabello largo', resumen: 'Alisado progresivo, debajo de los hombros', unidad: 'por persona', precio: [200000, 600000, 330000], especialidades: ['peluqueria'], duracionMin: 210 },
  { codigo: 'BEL-TRA-003', categoria: 'tratamientos', cups: null, nombre: 'Alisado permanente', resumen: 'Alisado definitivo del cabello natural', unidad: 'por persona', precio: [200000, 800000, 380000], especialidades: ['peluqueria?'], duracionMin: 240 },
  { codigo: 'BEL-TRA-004', categoria: 'tratamientos', cups: null, nombre: 'Bótox capilar', resumen: 'Tratamiento de hidratación y brillo; no lleva inyecciones', unidad: 'por persona', precio: [90000, 350000, 170000], especialidades: ['peluqueria'], duracionMin: 120 },
  { codigo: 'BEL-TRA-005', categoria: 'tratamientos', cups: null, nombre: 'Hidratación capilar profunda', resumen: 'Mascarilla, masaje y cepillado', unidad: 'por persona', precio: [40000, 160000, 80000], especialidades: ['peluqueria'], duracionMin: 60 },
  { codigo: 'BEL-TRA-006', categoria: 'tratamientos', cups: null, nombre: 'Cirugía capilar', resumen: 'Reconstrucción cosmética del cabello maltratado', unidad: 'por persona', precio: [80000, 300000, 150000], especialidades: ['peluqueria?'], duracionMin: 90 },
  { codigo: 'BEL-TRA-007', categoria: 'tratamientos', cups: null, nombre: 'Tratamiento para la caída', resumen: 'Cosmético, con masaje del cuero cabelludo', unidad: 'por sesión', precio: [50000, 200000, 100000], especialidades: ['peluqueria?', 'barberia?'], duracionMin: 45 },
  { codigo: 'BEL-TRA-008', categoria: 'tratamientos', cups: null, nombre: 'Extensiones de cabello', resumen: 'Instalación; el cabello se cotiza aparte', unidad: 'por instalación', precio: [120000, 600000, 280000], especialidades: ['peluqueria?', 'trenzas?'], duracionMin: 180 },
  { codigo: 'BEL-TRA-009', categoria: 'tratamientos', cups: null, nombre: 'Mantenimiento de extensiones', resumen: 'Subir, limpiar y reacomodar', unidad: 'por persona', precio: [80000, 350000, 160000], especialidades: ['peluqueria?', 'trenzas?'], duracionMin: 120 },

  // ---------------- Barbería ----------------
  { codigo: 'BEL-BAR-001', categoria: 'barberia', cups: null, nombre: 'Corte de cabello', resumen: 'Con máquina o tijera', unidad: 'por persona', precio: [18000, 55000, 28000], especialidades: ['barberia'], duracionMin: 35 },
  { codigo: 'BEL-BAR-002', categoria: 'barberia', cups: null, nombre: 'Corte con degradado', resumen: 'Degradado y contornos con navaja', unidad: 'por persona', precio: [20000, 65000, 33000], especialidades: ['barberia'], duracionMin: 45 },
  { codigo: 'BEL-BAR-003', categoria: 'barberia', cups: null, nombre: 'Arreglo de barba', resumen: 'Perfilado, navaja y aceite', unidad: 'por persona', precio: [12000, 40000, 20000], especialidades: ['barberia'], duracionMin: 25 },
  { codigo: 'BEL-BAR-004', categoria: 'barberia', cups: null, nombre: 'Corte y barba', resumen: 'El servicio completo', unidad: 'por persona', precio: [28000, 80000, 45000], especialidades: ['barberia'], duracionMin: 60 },
  { codigo: 'BEL-BAR-005', categoria: 'barberia', cups: null, nombre: 'Afeitado clásico', resumen: 'Toalla caliente, navaja y bálsamo', unidad: 'por persona', precio: [20000, 60000, 32000], especialidades: ['barberia'], duracionMin: 35 },
  { codigo: 'BEL-BAR-006', categoria: 'barberia', cups: null, nombre: 'Cejas de caballero', resumen: 'Limpieza con navaja o cera', unidad: 'por persona', precio: [6000, 25000, 12000], especialidades: ['barberia'], duracionMin: 15 },
  { codigo: 'BEL-BAR-007', categoria: 'barberia', cups: null, nombre: 'Diseño con navaja', resumen: 'Líneas o figuras en el corte', unidad: 'por diseño', precio: [8000, 40000, 15000], especialidades: ['barberia?'], duracionMin: 15 },
  { codigo: 'BEL-BAR-008', categoria: 'barberia', cups: null, nombre: 'Color de barba o canas', resumen: 'Camuflaje con tinte', unidad: 'por persona', precio: [25000, 90000, 45000], especialidades: ['barberia?'], duracionMin: 40 },
  { codigo: 'BEL-BAR-009', categoria: 'barberia', cups: null, nombre: 'Limpieza facial exprés', resumen: 'Exfoliación, vapor y mascarilla negra', unidad: 'por persona', precio: [25000, 90000, 45000], especialidades: ['barberia?'], duracionMin: 30 },

  // ---------------- Uñas ----------------
  { codigo: 'BEL-UNA-001', categoria: 'unas', cups: null, nombre: 'Manicure tradicional', resumen: 'Limpieza, limado y esmalte', unidad: 'por persona', precio: [15000, 45000, 24000], especialidades: ['unas'], duracionMin: 40 },
  { codigo: 'BEL-UNA-002', categoria: 'unas', cups: null, nombre: 'Pedicure tradicional', resumen: 'Limpieza, limado y esmalte', unidad: 'por persona', precio: [18000, 55000, 30000], especialidades: ['unas'], duracionMin: 50 },
  { codigo: 'BEL-UNA-003', categoria: 'unas', cups: null, nombre: 'Manicure semipermanente', resumen: 'Esmalte de larga duración con lámpara', unidad: 'por persona', precio: [35000, 90000, 55000], especialidades: ['unas'], duracionMin: 60 },
  { codigo: 'BEL-UNA-004', categoria: 'unas', cups: null, nombre: 'Pedicure semipermanente', resumen: 'Esmalte de larga duración con lámpara', unidad: 'por persona', precio: [38000, 95000, 60000], especialidades: ['unas'], duracionMin: 60 },
  { codigo: 'BEL-UNA-005', categoria: 'unas', cups: null, nombre: 'Manicure y pedicure tradicional', resumen: 'El servicio completo', unidad: 'por persona', precio: [32000, 90000, 50000], especialidades: ['unas'], duracionMin: 90 },
  { codigo: 'BEL-UNA-006', categoria: 'unas', cups: null, nombre: 'Manicure y pedicure de caballero', resumen: 'Limpieza y brillo', unidad: 'por persona', precio: [30000, 90000, 48000], especialidades: ['unas?', 'barberia?'], duracionMin: 75 },
  { codigo: 'BEL-UNA-007', categoria: 'unas', cups: null, nombre: 'Uñas acrílicas', resumen: 'Montaje completo con esmalte', unidad: 'por juego', precio: [80000, 220000, 120000], especialidades: ['unas'], duracionMin: 120 },
  { codigo: 'BEL-UNA-008', categoria: 'unas', cups: null, nombre: 'Uñas en polygel o gel', resumen: 'Montaje completo con esmalte', unidad: 'por juego', precio: [80000, 220000, 125000], especialidades: ['unas'], duracionMin: 120 },
  { codigo: 'BEL-UNA-009', categoria: 'unas', cups: null, nombre: 'Uñas press on', resumen: 'Juego a la medida, con preparación', unidad: 'por juego', precio: [45000, 150000, 80000], especialidades: ['unas?'], duracionMin: 50 },
  { codigo: 'BEL-UNA-010', categoria: 'unas', cups: null, nombre: 'Baño de acrílico o forrado', resumen: 'Refuerzo sobre la uña natural', unidad: 'por juego', precio: [50000, 130000, 80000], especialidades: ['unas'], duracionMin: 75 },
  { codigo: 'BEL-UNA-011', categoria: 'unas', cups: null, nombre: 'Mantenimiento de acrílico o gel', resumen: 'Relleno del crecimiento y esmalte', unidad: 'por juego', precio: [55000, 150000, 85000], especialidades: ['unas'], duracionMin: 90 },
  { codigo: 'BEL-UNA-012', categoria: 'unas', cups: null, nombre: 'Retiro de semipermanente', resumen: 'Sin maltratar la uña', unidad: 'por juego', precio: [8000, 30000, 15000], especialidades: ['unas'], duracionMin: 20 },
  { codigo: 'BEL-UNA-013', categoria: 'unas', cups: null, nombre: 'Retiro de acrílico o gel', resumen: 'Con limado e hidratación', unidad: 'por juego', precio: [18000, 50000, 28000], especialidades: ['unas'], duracionMin: 40 },
  { codigo: 'BEL-UNA-014', categoria: 'unas', cups: null, nombre: 'Decoración sencilla', resumen: 'Líneas, puntos o francés en las uñas', unidad: 'por juego', precio: [8000, 35000, 18000], especialidades: ['unas'], duracionMin: 20 },
  { codigo: 'BEL-UNA-015', categoria: 'unas', cups: null, nombre: 'Decoración a mano alzada o con pedrería', resumen: 'Diseño elaborado en las uñas', unidad: 'por juego', precio: [20000, 100000, 45000], especialidades: ['unas?'], duracionMin: 45 },
  { codigo: 'BEL-UNA-016', categoria: 'unas', cups: null, nombre: 'Reparación de una uña', resumen: 'Uña partida o caída', unidad: 'por uña', precio: [5000, 20000, 10000], especialidades: ['unas?'], duracionMin: 10 },
  { codigo: 'BEL-UNA-017', categoria: 'unas', cups: null, nombre: 'Spa de manos o pies', resumen: 'Exfoliación, mascarilla e hidratación', unidad: 'por persona', precio: [25000, 90000, 45000], especialidades: ['unas', 'spa?'], duracionMin: 40 },
  { codigo: 'BEL-UNA-018', categoria: 'unas', cups: null, nombre: 'Uñas para niñas', resumen: 'Limado, esmalte y calcomanías', unidad: 'por persona', precio: [12000, 35000, 20000], especialidades: ['unas?'], duracionMin: 25 },

  // ---------------- Pestañas y cejas ----------------
  { codigo: 'BEL-PES-001', categoria: 'pestanas-cejas', cups: null, nombre: 'Diseño de cejas', resumen: 'Medición y depilación con cera, hilo o pinza', unidad: 'por persona', precio: [15000, 60000, 28000], especialidades: ['pestanas-cejas', 'depilacion?'], duracionMin: 25 },
  { codigo: 'BEL-PES-002', categoria: 'pestanas-cejas', cups: null, nombre: 'Diseño de cejas con henna', resumen: 'Depilación y color temporal', unidad: 'por persona', precio: [25000, 85000, 42000], especialidades: ['pestanas-cejas'], duracionMin: 40 },
  { codigo: 'BEL-PES-003', categoria: 'pestanas-cejas', cups: null, nombre: 'Laminado de cejas', resumen: 'Cejas peinadas y con más volumen', unidad: 'por persona', precio: [50000, 160000, 85000], especialidades: ['pestanas-cejas'], duracionMin: 60 },
  { codigo: 'BEL-PES-004', categoria: 'pestanas-cejas', cups: null, nombre: 'Lifting de pestañas', resumen: 'Curvatura de la pestaña natural, con tinte', unidad: 'por persona', precio: [50000, 170000, 90000], especialidades: ['pestanas-cejas'], duracionMin: 60 },
  { codigo: 'BEL-PES-005', categoria: 'pestanas-cejas', cups: null, nombre: 'Tinte de pestañas o cejas', resumen: 'Color semipermanente', unidad: 'por persona', precio: [18000, 60000, 32000], especialidades: ['pestanas-cejas?'], duracionMin: 25 },
  { codigo: 'BEL-PES-006', categoria: 'pestanas-cejas', cups: null, nombre: 'Extensiones de pestañas clásicas', resumen: 'Una extensión por cada pestaña', unidad: 'por juego', precio: [80000, 220000, 130000], especialidades: ['pestanas-cejas'], duracionMin: 120 },
  { codigo: 'BEL-PES-007', categoria: 'pestanas-cejas', cups: null, nombre: 'Extensiones de pestañas híbridas', resumen: 'Mezcla de clásicas y volumen', unidad: 'por juego', precio: [100000, 260000, 155000], especialidades: ['pestanas-cejas'], duracionMin: 135 },
  { codigo: 'BEL-PES-008', categoria: 'pestanas-cejas', cups: null, nombre: 'Extensiones de pestañas con volumen', resumen: 'Efecto tupido, en abanico', unidad: 'por juego', precio: [120000, 320000, 185000], especialidades: ['pestanas-cejas'], duracionMin: 150 },
  { codigo: 'BEL-PES-009', categoria: 'pestanas-cejas', cups: null, nombre: 'Retoque de extensiones de pestañas', resumen: 'Dentro de las tres semanas', unidad: 'por juego', precio: [50000, 160000, 85000], especialidades: ['pestanas-cejas'], duracionMin: 75 },
  { codigo: 'BEL-PES-010', categoria: 'pestanas-cejas', cups: null, nombre: 'Retiro de extensiones de pestañas', resumen: 'Con removedor, sin tirar', unidad: 'por persona', precio: [15000, 60000, 30000], especialidades: ['pestanas-cejas'], duracionMin: 30 },
  { codigo: 'BEL-PES-011', categoria: 'pestanas-cejas', cups: null, nombre: 'Pestañas en grupos o tira', resumen: 'Para un evento, duran pocos días', unidad: 'por persona', precio: [15000, 60000, 30000], especialidades: ['pestanas-cejas?', 'maquillaje?'], duracionMin: 25 },

  // ---------------- Micropigmentación ----------------
  { codigo: 'BEL-MIC-001', categoria: 'micropigmentacion', cups: null, nombre: 'Microblading de cejas', resumen: 'Pelo a pelo; se confirma en la valoración', unidad: 'por persona', precio: [250000, 900000, 450000], especialidades: ['micropigmentacion'], duracionMin: 150 },
  { codigo: 'BEL-MIC-002', categoria: 'micropigmentacion', cups: null, nombre: 'Cejas en polvo o sombreadas', resumen: 'Efecto maquillado; se confirma en la valoración', unidad: 'por persona', precio: [280000, 950000, 480000], especialidades: ['micropigmentacion'], duracionMin: 150 },
  { codigo: 'BEL-MIC-003', categoria: 'micropigmentacion', cups: null, nombre: 'Micropigmentación de labios', resumen: 'Color y contorno; se confirma en la valoración', unidad: 'por persona', precio: [300000, 1000000, 520000], especialidades: ['micropigmentacion'], duracionMin: 150 },
  { codigo: 'BEL-MIC-004', categoria: 'micropigmentacion', cups: null, nombre: 'Delineado de ojos permanente', resumen: 'Línea de pestañas; se confirma en la valoración', unidad: 'por persona', precio: [200000, 800000, 400000], especialidades: ['micropigmentacion?'], duracionMin: 120 },
  { codigo: 'BEL-MIC-005', categoria: 'micropigmentacion', cups: null, nombre: 'Retoque de micropigmentación', resumen: 'A partir del primer mes', unidad: 'por persona', precio: [80000, 350000, 160000], especialidades: ['micropigmentacion'], duracionMin: 90 },
  { codigo: 'BEL-MIC-006', categoria: 'micropigmentacion', cups: null, nombre: 'Valoración y diseño', resumen: 'Prueba de forma y color, sin pigmento', unidad: 'por persona', precio: [20000, 100000, 45000], especialidades: ['micropigmentacion?'], duracionMin: 30 },

  // ---------------- Maquillaje ----------------
  { codigo: 'BEL-MAQ-001', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje social', resumen: 'Para el día o la noche', unidad: 'por persona', precio: [70000, 280000, 120000], especialidades: ['maquillaje'], duracionMin: 60 },
  { codigo: 'BEL-MAQ-002', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje social con pestañas', resumen: 'Incluye pestañas postizas', unidad: 'por persona', precio: [85000, 320000, 145000], especialidades: ['maquillaje'], duracionMin: 75 },
  { codigo: 'BEL-MAQ-003', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje y peinado', resumen: 'Todo para el evento', unidad: 'por persona', precio: [130000, 450000, 220000], especialidades: ['maquillaje'], duracionMin: 120 },
  { codigo: 'BEL-MAQ-004', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje de grado o quince años', resumen: 'Larga duración, para fotos', unidad: 'por persona', precio: [120000, 400000, 200000], especialidades: ['maquillaje', 'novias?'], duracionMin: 75 },
  { codigo: 'BEL-MAQ-005', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje de novia', resumen: 'Larga duración, con pestañas', unidad: 'por persona', precio: [200000, 1200000, 420000], especialidades: ['maquillaje?', 'novias'], duracionMin: 90 },
  { codigo: 'BEL-MAQ-006', categoria: 'maquillaje', cups: null, nombre: 'Prueba de maquillaje de novia', resumen: 'Antes de la boda', unidad: 'por prueba', precio: [100000, 450000, 200000], especialidades: ['novias'], duracionMin: 90 },
  { codigo: 'BEL-MAQ-007', categoria: 'maquillaje', cups: null, nombre: 'Paquete de novia', resumen: 'Maquillaje, peinado y prueba de los dos', unidad: 'por novia', precio: [450000, 2200000, 900000], especialidades: ['novias'], duracionMin: 180 },
  { codigo: 'BEL-MAQ-008', categoria: 'maquillaje', cups: null, nombre: 'Paquete de quinceañera', resumen: 'Maquillaje, peinado y uñas', unidad: 'por quinceañera', precio: [250000, 900000, 450000], especialidades: ['novias'], duracionMin: 180 },
  { codigo: 'BEL-MAQ-009', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje para acompañantes', resumen: 'Mamás, damas y familia', unidad: 'por persona', precio: [80000, 300000, 130000], especialidades: ['novias', 'maquillaje?'], duracionMin: 60 },
  { codigo: 'BEL-MAQ-010', categoria: 'maquillaje', cups: null, nombre: 'Maquillaje artístico o de fantasía', resumen: 'Caracterización, disfraz o show', unidad: 'por persona', precio: [80000, 450000, 180000], especialidades: ['maquillaje?'], duracionMin: 90 },
  { codigo: 'BEL-MAQ-011', categoria: 'maquillaje', cups: null, nombre: 'Automaquillaje', resumen: 'Clase personal con sus productos', unidad: 'por clase', precio: [120000, 450000, 220000], especialidades: ['maquillaje?'], duracionMin: 150 },

  // ---------------- Depilación ----------------
  { codigo: 'BEL-DEP-001', categoria: 'depilacion', cups: null, nombre: 'Bozo o mentón', resumen: 'Con cera o hilo', unidad: 'por zona', precio: [8000, 30000, 14000], especialidades: ['depilacion'], duracionMin: 15 },
  { codigo: 'BEL-DEP-002', categoria: 'depilacion', cups: null, nombre: 'Rostro completo', resumen: 'Con cera o hilo', unidad: 'por persona', precio: [25000, 80000, 42000], especialidades: ['depilacion'], duracionMin: 30 },
  { codigo: 'BEL-DEP-003', categoria: 'depilacion', cups: null, nombre: 'Axilas', resumen: 'Con cera', unidad: 'por persona', precio: [15000, 50000, 25000], especialidades: ['depilacion'], duracionMin: 20 },
  { codigo: 'BEL-DEP-004', categoria: 'depilacion', cups: null, nombre: 'Media pierna', resumen: 'Con cera', unidad: 'por persona', precio: [25000, 80000, 42000], especialidades: ['depilacion'], duracionMin: 35 },
  { codigo: 'BEL-DEP-005', categoria: 'depilacion', cups: null, nombre: 'Pierna completa', resumen: 'Con cera', unidad: 'por persona', precio: [40000, 130000, 70000], especialidades: ['depilacion'], duracionMin: 60 },
  { codigo: 'BEL-DEP-006', categoria: 'depilacion', cups: null, nombre: 'Brazos', resumen: 'Con cera', unidad: 'por persona', precio: [25000, 80000, 42000], especialidades: ['depilacion'], duracionMin: 35 },
  { codigo: 'BEL-DEP-007', categoria: 'depilacion', cups: null, nombre: 'Bikini clásico', resumen: 'Con cera', unidad: 'por persona', precio: [30000, 90000, 48000], especialidades: ['depilacion'], duracionMin: 30 },
  { codigo: 'BEL-DEP-008', categoria: 'depilacion', cups: null, nombre: 'Bikini completo', resumen: 'Con cera', unidad: 'por persona', precio: [45000, 140000, 75000], especialidades: ['depilacion'], duracionMin: 45 },
  { codigo: 'BEL-DEP-009', categoria: 'depilacion', cups: null, nombre: 'Espalda o pecho', resumen: 'Con cera', unidad: 'por zona', precio: [35000, 120000, 60000], especialidades: ['depilacion'], duracionMin: 40 },
  { codigo: 'BEL-DEP-010', categoria: 'depilacion', cups: null, nombre: 'Láser, zona pequeña', resumen: 'Bozo, axilas o mentón', unidad: 'por sesión', precio: [40000, 180000, 80000], especialidades: ['depilacion?'], duracionMin: 20 },
  { codigo: 'BEL-DEP-011', categoria: 'depilacion', cups: null, nombre: 'Láser, zona mediana', resumen: 'Bikini, media pierna o brazos', unidad: 'por sesión', precio: [70000, 300000, 140000], especialidades: ['depilacion?'], duracionMin: 40 },
  { codigo: 'BEL-DEP-012', categoria: 'depilacion', cups: null, nombre: 'Láser, zona grande', resumen: 'Pierna completa, espalda o pecho', unidad: 'por sesión', precio: [110000, 450000, 220000], especialidades: ['depilacion?'], duracionMin: 60 },
  { codigo: 'BEL-DEP-013', categoria: 'depilacion', cups: null, nombre: 'Láser, cuerpo completo', resumen: 'Todas las zonas en una cita', unidad: 'por sesión', precio: [250000, 900000, 450000], especialidades: ['depilacion?'], duracionMin: 120 },

  // ---------------- Tratamientos faciales ----------------
  { codigo: 'BEL-FAC-001', categoria: 'facial', cups: null, nombre: 'Limpieza facial básica', resumen: 'Limpieza, exfoliación y mascarilla', unidad: 'por sesión', precio: [40000, 120000, 65000], especialidades: ['facial'], duracionMin: 45 },
  { codigo: 'BEL-FAC-002', categoria: 'facial', cups: null, nombre: 'Limpieza facial profunda', resumen: 'Vapor, extracción, mascarilla e hidratación', unidad: 'por sesión', precio: [60000, 220000, 110000], especialidades: ['facial'], duracionMin: 75 },
  { codigo: 'BEL-FAC-003', categoria: 'facial', cups: null, nombre: 'Hidratación facial', resumen: 'Sérum, mascarilla y masaje', unidad: 'por sesión', precio: [60000, 250000, 115000], especialidades: ['facial'], duracionMin: 60 },
  { codigo: 'BEL-FAC-004', categoria: 'facial', cups: null, nombre: 'Tratamiento facial para el acné', resumen: 'Cosmético, no reemplaza al dermatólogo', unidad: 'por sesión', precio: [70000, 280000, 130000], especialidades: ['facial'], duracionMin: 75 },
  { codigo: 'BEL-FAC-005', categoria: 'facial', cups: null, nombre: 'Tratamiento facial antiedad', resumen: 'Sérum, masaje y aparatología cosmética', unidad: 'por sesión', precio: [80000, 400000, 170000], especialidades: ['facial'], duracionMin: 75 },
  { codigo: 'BEL-FAC-006', categoria: 'facial', cups: null, nombre: 'Tratamiento para manchas', resumen: 'Cosmético; se confirma en la valoración', unidad: 'por sesión', precio: [80000, 380000, 160000], especialidades: ['facial?'], duracionMin: 60 },
  { codigo: 'BEL-FAC-007', categoria: 'facial', cups: null, nombre: 'Exfoliación cosmética suave', resumen: 'Renueva la capa superficial de la piel', unidad: 'por sesión', precio: [70000, 300000, 140000], especialidades: ['facial?'], duracionMin: 45 },
  { codigo: 'BEL-FAC-008', categoria: 'facial', cups: null, nombre: 'Punta de diamante', resumen: 'Exfoliación con equipo, sin agujas', unidad: 'por sesión', precio: [60000, 220000, 110000], especialidades: ['facial'], duracionMin: 45 },
  { codigo: 'BEL-FAC-009', categoria: 'facial', cups: null, nombre: 'Hidrodermoabrasión', resumen: 'Limpieza con agua, aire y sérum', unidad: 'por sesión', precio: [120000, 450000, 210000], especialidades: ['facial?'], duracionMin: 60 },
  { codigo: 'BEL-FAC-010', categoria: 'facial', cups: null, nombre: 'Radiofrecuencia facial', resumen: 'Aparatología, sin agujas', unidad: 'por sesión', precio: [70000, 300000, 140000], especialidades: ['facial?'], duracionMin: 45 },
  { codigo: 'BEL-FAC-011', categoria: 'facial', cups: null, nombre: 'Máscara de luz LED', resumen: 'Complemento del tratamiento facial', unidad: 'por sesión', precio: [25000, 120000, 55000], especialidades: ['facial?'], duracionMin: 25 },
  { codigo: 'BEL-FAC-012', categoria: 'facial', cups: null, nombre: 'Valoración facial', resumen: 'Tipo de piel y plan de cuidado', unidad: 'por persona', precio: [15000, 90000, 40000], especialidades: ['facial'], duracionMin: 30 },

  // ---------------- Tratamientos corporales ----------------
  { codigo: 'BEL-COR-001', categoria: 'corporal', cups: null, nombre: 'Masaje reductor', resumen: 'Manual, en abdomen, cintura o piernas', unidad: 'por sesión', precio: [45000, 160000, 80000], especialidades: ['corporal'], duracionMin: 60 },
  { codigo: 'BEL-COR-002', categoria: 'corporal', cups: null, nombre: 'Drenaje linfático estético', resumen: 'Manual, para piernas cansadas o retención', unidad: 'por sesión', precio: [60000, 200000, 100000], especialidades: ['corporal', 'spa?'], duracionMin: 60 },
  { codigo: 'BEL-COR-003', categoria: 'corporal', cups: null, nombre: 'Maderoterapia', resumen: 'Masaje con implementos de madera', unidad: 'por sesión', precio: [50000, 170000, 85000], especialidades: ['corporal'], duracionMin: 60 },
  { codigo: 'BEL-COR-004', categoria: 'corporal', cups: null, nombre: 'Cavitación', resumen: 'Ultrasonido estético por zona', unidad: 'por sesión', precio: [50000, 200000, 95000], especialidades: ['corporal'], duracionMin: 45 },
  { codigo: 'BEL-COR-005', categoria: 'corporal', cups: null, nombre: 'Radiofrecuencia corporal', resumen: 'Para la firmeza de la piel, por zona', unidad: 'por sesión', precio: [60000, 220000, 105000], especialidades: ['corporal'], duracionMin: 45 },
  { codigo: 'BEL-COR-006', categoria: 'corporal', cups: null, nombre: 'Vacumterapia', resumen: 'Succión para moldear glúteos o piernas', unidad: 'por sesión', precio: [45000, 170000, 85000], especialidades: ['corporal'], duracionMin: 45 },
  { codigo: 'BEL-COR-007', categoria: 'corporal', cups: null, nombre: 'Presoterapia', resumen: 'Botas de presión para las piernas', unidad: 'por sesión', precio: [40000, 150000, 75000], especialidades: ['corporal?', 'spa?'], duracionMin: 40 },
  { codigo: 'BEL-COR-008', categoria: 'corporal', cups: null, nombre: 'Plan reductor combinado', resumen: 'Varias técnicas en la misma cita', unidad: 'por sesión', precio: [80000, 280000, 140000], especialidades: ['corporal'], duracionMin: 90 },
  { codigo: 'BEL-COR-009', categoria: 'corporal', cups: null, nombre: 'Exfoliación corporal', resumen: 'Cuerpo completo, con hidratación', unidad: 'por sesión', precio: [70000, 260000, 130000], especialidades: ['corporal?', 'spa'], duracionMin: 60 },
  { codigo: 'BEL-COR-010', categoria: 'corporal', cups: null, nombre: 'Bronceado con aerógrafo', resumen: 'Color temporal, sin sol', unidad: 'por persona', precio: [70000, 250000, 130000], especialidades: ['corporal?'], duracionMin: 40 },
  { codigo: 'BEL-COR-011', categoria: 'corporal', cups: null, nombre: 'Bronceado con cinta', resumen: 'Marcas de bikini, con sol o cámara', unidad: 'por persona', precio: [60000, 220000, 110000], especialidades: ['corporal?'], duracionMin: 90 },
  { codigo: 'BEL-COR-012', categoria: 'corporal', cups: null, nombre: 'Valoración corporal', resumen: 'Medidas y plan de sesiones', unidad: 'por persona', precio: [15000, 90000, 40000], especialidades: ['corporal'], duracionMin: 30 },

  // ---------------- Masajes y spa ----------------
  { codigo: 'BEL-SPA-001', categoria: 'spa', cups: null, nombre: 'Masaje relajante de 60 minutos', resumen: 'Cuerpo completo, con aceites', unidad: 'por persona', precio: [70000, 250000, 120000], especialidades: ['spa'], duracionMin: 60 },
  { codigo: 'BEL-SPA-002', categoria: 'spa', cups: null, nombre: 'Masaje relajante de 30 minutos', resumen: 'Espalda, cuello y hombros', unidad: 'por persona', precio: [40000, 140000, 70000], especialidades: ['spa'], duracionMin: 30 },
  { codigo: 'BEL-SPA-003', categoria: 'spa', cups: null, nombre: 'Masaje descontracturante', resumen: 'Presión profunda, sin fines médicos', unidad: 'por persona', precio: [80000, 280000, 135000], especialidades: ['spa'], duracionMin: 60 },
  { codigo: 'BEL-SPA-004', categoria: 'spa', cups: null, nombre: 'Masaje con piedras calientes', resumen: 'Cuerpo completo', unidad: 'por persona', precio: [90000, 320000, 155000], especialidades: ['spa'], duracionMin: 75 },
  { codigo: 'BEL-SPA-005', categoria: 'spa', cups: null, nombre: 'Masaje de pies', resumen: 'Reflexología de relajación', unidad: 'por persona', precio: [40000, 140000, 70000], especialidades: ['spa'], duracionMin: 40 },
  { codigo: 'BEL-SPA-006', categoria: 'spa', cups: null, nombre: 'Chocolaterapia o vinoterapia', resumen: 'Envoltura, exfoliación y masaje', unidad: 'por persona', precio: [100000, 350000, 170000], especialidades: ['spa'], duracionMin: 90 },
  { codigo: 'BEL-SPA-007', categoria: 'spa', cups: null, nombre: 'Sauna, turco o jacuzzi', resumen: 'Uso de la zona húmeda', unidad: 'por persona', precio: [30000, 120000, 55000], especialidades: ['spa?'], duracionMin: 60 },
  { codigo: 'BEL-SPA-008', categoria: 'spa', cups: null, nombre: 'Día de spa individual', resumen: 'Masaje, facial, exfoliación y zona húmeda', unidad: 'por persona', precio: [160000, 600000, 290000], especialidades: ['spa'], duracionMin: 180 },
  { codigo: 'BEL-SPA-009', categoria: 'spa', cups: null, nombre: 'Plan de spa en pareja', resumen: 'Masaje y decoración para dos', unidad: 'por pareja', precio: [220000, 850000, 400000], especialidades: ['spa'], duracionMin: 120 },
  { codigo: 'BEL-SPA-010', categoria: 'spa', cups: null, nombre: 'Spa para niñas', resumen: 'Manicure, mascarilla y bata', unidad: 'por niña', precio: [40000, 140000, 70000], especialidades: ['spa?', 'unas?'], duracionMin: 60 },

  // ---------------- Ajustes ----------------
  // En maquillaje y novias es común ir hasta donde está el cliente: lo traen marcado
  { codigo: 'BEL-REC-001', categoria: 'recargos', cups: null, nombre: 'Servicio a domicilio', resumen: 'Vamos hasta tu casa, hotel o lugar del evento', unidad: 'por visita', precio: [10000, 80000, 25000], especialidades: TODAS.map((s) => (['maquillaje', 'novias'].includes(s) ? s : s + '?')), tipo: 'RECARGO' },
  { codigo: 'BEL-REC-002', categoria: 'recargos', cups: null, nombre: 'Horario de madrugada, domingo o festivo', resumen: 'Fuera del horario habitual', unidad: 'sobre el total', precio: [10, 40, 20], especialidades: opcional(TODAS), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'BEL-REC-003', categoria: 'recargos', cups: null, nombre: 'Cabello muy largo o abundante', resumen: 'Pasa de la mitad de la espalda o necesita más producto', unidad: 'sobre el total', precio: [10, 50, 25], especialidades: ['peluqueria?', 'trenzas?'], tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'BEL-REC-004', categoria: 'recargos', cups: null, nombre: 'Descuento por varios servicios', resumen: 'Cuando el cliente toma tres o más servicios o sesiones', unidad: 'sobre el total', precio: [-20, -5, -10], especialidades: opcional(TODAS), tipo: 'RECARGO', modo: 'PORCENTAJE' },
]

export const FUENTES_BELLEZA = { FUENTE_MERCADO, FUENTE_RECARGO }
