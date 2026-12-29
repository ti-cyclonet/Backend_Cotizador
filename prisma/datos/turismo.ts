/**
 * Sector turismo · catálogo de unidades constructivas (UC)
 * -------------------------------------------------------------------------
 * Operadores de tours, islas y playa, naturaleza, aventura, buceo, cultura y
 * café, hoteles y hostales, fincas y glamping, transporte turístico, guías,
 * agencias con paquetes propios y viajes de grupos.
 *
 * Lo que cambia frente a los otros sectores (se resuelve en la app):
 * - El cliente dice una vez cuántas personas van y cuántas noches. Eso se pone
 *   solo en las unidades exactas "por persona", "por noche" y "por persona y
 *   noche" (personas × noches).
 * - NINOS: descuento sobre lo que se cobra por persona, solo a los niños.
 * - GRUPOS: descuento cuando van 10 o más, sin importar cuántos servicios.
 * - La cita es para hablar del viaje, no el viaje.
 *
 * Fuera a propósito: tiquetes aéreos (cambian a cada momento) y todo lo que
 * exija controlar cupos. El precio es aproximado y el negocio confirma.
 *
 * PRECIOS: estimados iniciales para Colombia, diciembre de 2026. Islas del
 * Rosario y Guatapé se orientaron con tarifas publicadas por agencias; lo
 * demás falta confirmarlo con operadores. Las entradas a parques las fija
 * cada parque y cambian cada año.
 */
import type { UCDato } from './salud'

const FUENTE_MERCADO = 'Estimado inicial de Kotiza para turismo, Colombia, diciembre 2026 (POR CONFIRMAR)'
const FUENTE_RECARGO = 'Práctica común del mercado (estimada; revisar)'

export const sectorTurismo = {
  slug: 'turismo',
  nombre: 'Turismo',
  descripcion: 'Tours, alojamiento, transporte, guías y paquetes de viaje',
  icono: 'Palmtree',
  orden: 5,
  referencia: {
    manual: 'Para turismo son estimados iniciales: cambian mucho según el destino, la temporada y lo que incluye',
  },
}

export const especialidadesTurismo = [
  { slug: 'tours', nombre: 'Tours y excursiones', descripcion: 'City tours, pueblos y salidas de un día', icono: 'MapPinned' },
  { slug: 'playas', nombre: 'Islas y playa', descripcion: 'Pasadías, clubes de playa y lanchas', icono: 'Palmtree' },
  { slug: 'naturaleza', nombre: 'Naturaleza y senderismo', descripcion: 'Caminatas, aves, cascadas y nevados', icono: 'Mountain' },
  { slug: 'aventura', nombre: 'Deportes de aventura', descripcion: 'Parapente, rafting, canopy y cuatrimotos', icono: 'Wind' },
  { slug: 'buceo', nombre: 'Buceo y actividades acuáticas', descripcion: 'Buceo, careteo, kayak, surf y pesca', icono: 'Waves' },
  { slug: 'cultura', nombre: 'Cultura, comida y café', descripcion: 'Museos, talleres, fincas cafeteras y comida', icono: 'Coffee' },
  { slug: 'hoteles', nombre: 'Hoteles y hostales', descripcion: 'Habitaciones, camas y servicios del hotel', icono: 'BedDouble' },
  { slug: 'fincas', nombre: 'Fincas, cabañas y glamping', descripcion: 'Casas completas, glamping y camping', icono: 'Tent' },
  { slug: 'transporte', nombre: 'Transporte turístico', descripcion: 'Traslados y vehículos con conductor', icono: 'Bus' },
  { slug: 'guias', nombre: 'Guías de turismo', descripcion: 'Guianza por horas, por día o en otro idioma', icono: 'Compass' },
  { slug: 'agencias', nombre: 'Agencias de viajes', descripcion: 'Paquetes de varios días y asesoría', icono: 'Luggage' },
  { slug: 'grupos', nombre: 'Colegios, empresas y grupos', descripcion: 'Salidas pedagógicas, integraciones y convenciones', icono: 'Users' },
]

export const categoriasTurismo = [
  { slug: 'paquetes', nombre: 'Paquetes', descripcion: 'Varios días con todo coordinado', icono: 'Luggage' },
  { slug: 'tours', nombre: 'Tours', descripcion: 'Salidas de un día o de unas horas', icono: 'MapPinned' },
  { slug: 'playas', nombre: 'Islas y playa', descripcion: 'Pasadías y paseos en el mar', icono: 'Palmtree' },
  { slug: 'naturaleza', nombre: 'Naturaleza', descripcion: 'Caminatas y observación', icono: 'Mountain' },
  { slug: 'aventura', nombre: 'Aventura', descripcion: 'Con equipo y personal entrenado', icono: 'Wind' },
  { slug: 'acuaticas', nombre: 'Buceo y agua', descripcion: 'Actividades en mar, río o embalse', icono: 'Waves' },
  { slug: 'cultura', nombre: 'Cultura, comida y café', descripcion: 'Experiencias locales', icono: 'Coffee' },
  { slug: 'alojamiento', nombre: 'Alojamiento', descripcion: 'Por noche', icono: 'BedDouble' },
  { slug: 'transporte', nombre: 'Transporte', descripcion: 'Traslados y vehículos', icono: 'Bus' },
  { slug: 'guias', nombre: 'Guías', descripcion: 'Acompañamiento con guía', icono: 'Compass' },
  { slug: 'grupos', nombre: 'Grupos', descripcion: 'Colegios, empresas y convenciones', icono: 'Users' },
  { slug: 'extras', nombre: 'Extras', descripcion: 'Lo que completa el viaje', icono: 'Ticket' },
  { slug: 'recargos', nombre: 'Ajustes', descripcion: 'Temporada, servicio privado y descuentos', icono: 'SlidersHorizontal' },
]

const TODAS = especialidadesTurismo.map((e) => e.slug)
const opcional = (l: string[]) => l.map((s) => s + '?')
const P = 'por persona', N = 'por noche', PN = 'por persona y noche'

const uc = (codigo: string, categoria: string, nombre: string, resumen: string, unidad: string, precio: UCDato['precio'], especialidades: string[], mas: Partial<UCDato> = {}): UCDato =>
  ({ codigo: `TUR-${codigo}`, categoria, cups: null, nombre, resumen, unidad, precio, especialidades, ...mas })
const ajuste = (codigo: string, nombre: string, resumen: string, unidad: string, precio: UCDato['precio'], especialidades: string[], modo: UCDato['modo'] = 'PORCENTAJE') =>
  uc(`REC-${codigo}`, 'recargos', nombre, resumen, unidad, precio, especialidades, { tipo: 'RECARGO', modo })

export const unidadesTurismo: UCDato[] = [
  // ---------------- Paquetes ----------------
  uc('PAQ-001', 'paquetes', 'Paquete de 2 días y 1 noche', 'Alojamiento, desayuno, un tour y traslados internos', P, [280000, 750000, 420000], ['agencias', 'tours?', 'fincas?']),
  uc('PAQ-002', 'paquetes', 'Paquete de 3 días y 2 noches', 'Alojamiento, desayunos, dos tours y traslados internos', P, [480000, 1300000, 750000], ['agencias', 'tours?']),
  uc('PAQ-003', 'paquetes', 'Paquete de 4 días y 3 noches', 'Alojamiento, desayunos, tres tours y traslados internos', P, [700000, 1900000, 1100000], ['agencias']),
  uc('PAQ-004', 'paquetes', 'Paquete de 5 días y 4 noches', 'Alojamiento, desayunos, tours y traslados internos', P, [900000, 2600000, 1450000], ['agencias']),
  uc('PAQ-005', 'paquetes', 'Plan romántico de 2 noches', 'Habitación decorada, cena y desayuno para dos', 'por pareja', [650000, 2200000, 1100000], ['agencias', 'hoteles?', 'fincas?']),
  uc('PAQ-006', 'paquetes', 'Luna de miel de 4 noches', 'Alojamiento especial, cena, tour y detalle de bienvenida', 'por pareja', [2500000, 9000000, 4500000], ['agencias']),
  uc('PAQ-007', 'paquetes', 'Eje Cafetero de 3 noches', 'Finca, tour de café, valle de Cocora y termales', P, [850000, 2200000, 1300000], ['agencias']),
  uc('PAQ-008', 'paquetes', 'Cartagena de 3 noches', 'Hotel, city tour e islas', P, [900000, 2500000, 1400000], ['agencias']),
  uc('PAQ-009', 'paquetes', 'Santa Marta y Tayrona de 3 noches', 'Hotel, parque y tour de playa', P, [800000, 2200000, 1250000], ['agencias']),
  uc('PAQ-010', 'paquetes', 'San Andrés de 3 noches, sin tiquetes', 'Hotel, vuelta a la isla y acuario', P, [950000, 2600000, 1500000], ['agencias']),
  uc('PAQ-011', 'paquetes', 'La Guajira de 3 días', 'Transporte 4x4, rancherías, comidas y guía', P, [750000, 1700000, 1100000], ['agencias', 'tours?']),
  uc('PAQ-012', 'paquetes', 'Amazonas de 4 días', 'Alojamiento, comidas, recorridos por el río y guía', P, [1300000, 3200000, 2000000], ['agencias', 'naturaleza?']),
  uc('PAQ-013', 'paquetes', 'Itinerario a la medida', 'Diseño del viaje día por día, sin reservas', 'por viaje', [80000, 400000, 180000], ['agencias', 'guias?']),

  // ---------------- Tours ----------------
  uc('TOU-001', 'tours', 'City tour de medio día', 'Lugares principales con guía y transporte', P, [45000, 140000, 75000], ['tours', 'guias?', 'agencias?']),
  uc('TOU-002', 'tours', 'City tour de día completo', 'Recorrido con guía, transporte y almuerzo', P, [100000, 280000, 160000], ['tours', 'agencias?']),
  uc('TOU-003', 'tours', 'Recorrido a pie por el centro histórico', 'Dos a tres horas con guía', P, [25000, 90000, 45000], ['tours', 'guias', 'cultura?']),
  uc('TOU-004', 'tours', 'Tour nocturno', 'Miradores, luces y parada para comer', P, [50000, 170000, 85000], ['tours']),
  uc('TOU-005', 'tours', 'Chiva rumbera', 'Recorrido con música y paradas', P, [45000, 130000, 70000], ['tours']),
  uc('TOU-006', 'tours', 'Pasadía a pueblo cercano', 'Transporte, guía y tiempo libre', P, [70000, 220000, 120000], ['tours', 'agencias?']),
  uc('TOU-007', 'tours', 'Guatapé y Piedra del Peñol', 'Transporte, guía, almuerzo y paseo en barco', P, [90000, 220000, 140000], ['tours?', 'agencias?']),
  uc('TOU-008', 'tours', 'Catedral de Sal y Zipaquirá', 'Transporte, guía y entrada', P, [150000, 350000, 220000], ['tours?', 'agencias?']),
  uc('TOU-009', 'tours', 'Villa de Leyva y Ráquira', 'Día completo con transporte y guía', P, [130000, 320000, 190000], ['tours?', 'agencias?']),
  uc('TOU-010', 'tours', 'Valle de Cocora y Salento', 'Transporte, guía y almuerzo', P, [110000, 280000, 170000], ['tours?', 'agencias?']),
  uc('TOU-011', 'tours', 'Volcán de lodo', 'Transporte, entrada y tiempo de playa', P, [70000, 180000, 110000], ['tours?', 'playas?']),
  uc('TOU-012', 'tours', 'Tour en bicicleta', 'Bicicleta, casco y guía por tres horas', P, [60000, 170000, 95000], ['tours', 'aventura?']),
  uc('TOU-013', 'tours', 'Tour de compras', 'Transporte y acompañamiento', P, [40000, 130000, 70000], ['tours?']),
  uc('TOU-014', 'tours', 'Tour religioso', 'Iglesias y santuarios con transporte y guía', P, [60000, 200000, 110000], ['tours?', 'agencias?']),

  // ---------------- Islas y playa ----------------
  uc('PLA-001', 'playas', 'Pasadía en isla', 'Lancha, almuerzo y uso de la playa', P, [140000, 420000, 230000], ['playas', 'agencias?']),
  uc('PLA-002', 'playas', 'Tour de cuatro o cinco islas', 'Lancha, almuerzo, careteo y guía', P, [185000, 420000, 280000], ['playas', 'agencias?']),
  uc('PLA-003', 'playas', 'Pasadía en club de playa', 'Transporte en lancha, almuerzo y cama de playa', P, [220000, 600000, 340000], ['playas']),
  uc('PLA-004', 'playas', 'Pasadía de playa por tierra', 'Transporte, almuerzo y tiempo libre', P, [80000, 220000, 130000], ['playas', 'tours?']),
  uc('PLA-005', 'playas', 'Lancha privada por el día', 'Con capitán y combustible, hasta 10 personas', 'por lancha', [1500000, 4500000, 2500000], ['playas']),
  uc('PLA-006', 'playas', 'Catamarán o velero al atardecer', 'Dos horas con bebida de bienvenida', P, [120000, 350000, 190000], ['playas']),
  uc('PLA-007', 'playas', 'Fiesta en bote', 'Música, bebida y paradas para nadar', P, [130000, 380000, 210000], ['playas']),
  uc('PLA-008', 'playas', 'Paseo en bahía', 'Una hora por la bahía', P, [35000, 120000, 65000], ['playas']),
  uc('PLA-009', 'playas', 'Vuelta a la isla', 'Recorrido con paradas en las playas', P, [45000, 150000, 80000], ['playas?']),
  uc('PLA-010', 'playas', 'Carpa y sillas de playa', 'Para cuatro personas', 'por día', [50000, 160000, 90000], ['playas', 'hoteles?']),
  uc('PLA-011', 'playas', 'Plancton luminoso', 'Recorrido nocturno en lancha', P, [60000, 180000, 100000], ['playas?']),

  // ---------------- Naturaleza ----------------
  uc('NAT-001', 'naturaleza', 'Caminata ecológica de medio día', 'Guía, hidratación y seguro', P, [40000, 130000, 70000], ['naturaleza', 'guias?']),
  uc('NAT-002', 'naturaleza', 'Caminata de día completo', 'Guía, transporte, refrigerio y seguro', P, [80000, 220000, 130000], ['naturaleza', 'agencias?']),
  uc('NAT-003', 'naturaleza', 'Caminata de varios días', 'Guía, comidas y campamento, por cada día', 'por persona y día', [180000, 520000, 300000], ['naturaleza?']),
  uc('NAT-004', 'naturaleza', 'Ciudad Perdida de 4 días', 'Guía, comidas, hamacas o camas y permisos', P, [1400000, 2600000, 1900000], ['naturaleza?', 'agencias?']),
  uc('NAT-005', 'naturaleza', 'Observación de aves', 'Medio día con guía experto', P, [120000, 450000, 230000], ['naturaleza', 'guias?']),
  uc('NAT-006', 'naturaleza', 'Avistamiento de ballenas', 'Salida en lancha entre julio y octubre', P, [90000, 280000, 160000], ['naturaleza?', 'playas?']),
  uc('NAT-007', 'naturaleza', 'Visita a cascadas', 'Caminata, guía y tiempo de baño', P, [50000, 170000, 90000], ['naturaleza']),
  uc('NAT-008', 'naturaleza', 'Nevado o páramo', 'Transporte, guía y desayuno', P, [150000, 420000, 240000], ['naturaleza?']),
  uc('NAT-009', 'naturaleza', 'Recorrido en manglares', 'En canoa con guía local', P, [40000, 140000, 75000], ['naturaleza', 'playas?']),
  uc('NAT-010', 'naturaleza', 'Observación de estrellas', 'Guía y telescopio', P, [50000, 180000, 95000], ['naturaleza?', 'fincas?']),
  uc('NAT-011', 'naturaleza', 'Safari llanero', 'Recorrido por la sabana con guía y almuerzo', P, [150000, 450000, 260000], ['naturaleza?']),
  uc('NAT-012', 'naturaleza', 'Termales', 'Transporte y entrada', P, [70000, 220000, 125000], ['naturaleza?', 'tours?']),

  // ---------------- Aventura ----------------
  uc('AVE-001', 'aventura', 'Vuelo en parapente', 'Biplaza con piloto, 15 a 20 minutos', P, [150000, 380000, 230000], ['aventura']),
  uc('AVE-002', 'aventura', 'Rafting', 'Descenso en río con equipo y guía', P, [70000, 220000, 120000], ['aventura']),
  uc('AVE-003', 'aventura', 'Canopy o tirolesa', 'Recorrido por cables con arnés', P, [35000, 130000, 70000], ['aventura']),
  uc('AVE-004', 'aventura', 'Torrentismo', 'Descenso por cascada con cuerdas', P, [70000, 200000, 120000], ['aventura']),
  uc('AVE-005', 'aventura', 'Escalada en roca', 'Medio día con instructor y equipo', P, [90000, 280000, 160000], ['aventura']),
  uc('AVE-006', 'aventura', 'Cuatrimoto', 'Una hora, una o dos personas', 'por cuatrimoto', [80000, 250000, 140000], ['aventura']),
  uc('AVE-007', 'aventura', 'Salto en bungee', 'Con instructor y equipo', P, [70000, 200000, 120000], ['aventura']),
  uc('AVE-008', 'aventura', 'Cabalgata', 'Dos horas con guía', P, [50000, 170000, 90000], ['aventura', 'fincas?', 'naturaleza?']),
  uc('AVE-009', 'aventura', 'Espeleología', 'Recorrido en cueva con equipo y guía', P, [50000, 180000, 95000], ['aventura']),
  uc('AVE-010', 'aventura', 'Ciclomontañismo', 'Bicicleta, casco y guía por medio día', P, [90000, 280000, 160000], ['aventura']),
  uc('AVE-011', 'aventura', 'Paquete de aventura del día', 'Dos o tres actividades con almuerzo', P, [160000, 450000, 270000], ['aventura', 'agencias?']),
  uc('AVE-012', 'aventura', 'Globo aerostático', 'Vuelo de 30 a 45 minutos', P, [450000, 1100000, 700000], ['aventura?']),
  uc('AVE-013', 'aventura', 'Video de la actividad', 'Cámara de acción y edición corta', P, [30000, 120000, 60000], ['aventura', 'buceo?']),

  // ---------------- Buceo y agua ----------------
  uc('AGU-001', 'acuaticas', 'Buceo de iniciación', 'Clase corta y una o dos inmersiones con instructor', P, [180000, 420000, 270000], ['buceo']),
  uc('AGU-002', 'acuaticas', 'Dos inmersiones para certificados', 'Lancha, tanques y guía', P, [200000, 480000, 300000], ['buceo']),
  uc('AGU-003', 'acuaticas', 'Curso de buceo básico', 'Teoría, piscina o aguas confinadas e inmersiones', P, [1100000, 2400000, 1600000], ['buceo']),
  uc('AGU-004', 'acuaticas', 'Curso de buceo avanzado', 'Cinco inmersiones con instructor', P, [1000000, 2200000, 1450000], ['buceo']),
  uc('AGU-005', 'acuaticas', 'Buceo nocturno', 'Una inmersión con linterna y guía', P, [150000, 380000, 230000], ['buceo']),
  uc('AGU-006', 'acuaticas', 'Careteo', 'Equipo, lancha y guía', P, [50000, 170000, 90000], ['buceo', 'playas']),
  uc('AGU-007', 'acuaticas', 'Kayak', 'Una hora con chaleco', P, [30000, 120000, 60000], ['buceo', 'naturaleza?', 'playas?']),
  uc('AGU-008', 'acuaticas', 'Paddle surf', 'Una hora de tabla con remo', P, [35000, 130000, 70000], ['buceo', 'playas?']),
  uc('AGU-009', 'acuaticas', 'Clase de surf', 'Dos horas con tabla e instructor', P, [80000, 220000, 130000], ['buceo']),
  uc('AGU-010', 'acuaticas', 'Clase de kitesurf', 'Una hora con equipo e instructor', 'por hora', [130000, 320000, 200000], ['buceo?']),
  uc('AGU-011', 'acuaticas', 'Moto acuática', 'Quince a treinta minutos', 'por moto', [90000, 300000, 160000], ['buceo?', 'playas?']),
  uc('AGU-012', 'acuaticas', 'Pesca deportiva', 'Medio día en lancha con capitán', 'por lancha', [900000, 3200000, 1700000], ['buceo?', 'playas?']),
  uc('AGU-013', 'acuaticas', 'Alquiler de equipo de buceo', 'Chaleco, regulador, traje y aletas', 'por día', [60000, 180000, 100000], ['buceo']),

  // ---------------- Cultura, comida y café ----------------
  uc('CUL-001', 'cultura', 'Tour de café', 'Recorrido por la finca y cata', P, [35000, 140000, 70000], ['cultura', 'fincas?', 'tours?']),
  uc('CUL-002', 'cultura', 'Tour de cacao', 'Del cultivo a la barra, con degustación', P, [35000, 140000, 70000], ['cultura', 'fincas?']),
  uc('CUL-003', 'cultura', 'Recorrido gastronómico', 'Cuatro o cinco paradas con comida', P, [90000, 280000, 160000], ['cultura', 'tours?']),
  uc('CUL-004', 'cultura', 'Clase de cocina típica', 'Ingredientes, clase y comida', P, [90000, 280000, 160000], ['cultura']),
  uc('CUL-005', 'cultura', 'Visita a museo con guía', 'Entrada y recorrido', P, [30000, 110000, 60000], ['cultura', 'guias?']),
  uc('CUL-006', 'cultura', 'Taller de artesanías', 'Materiales y pieza para llevar', P, [40000, 170000, 85000], ['cultura']),
  uc('CUL-007', 'cultura', 'Clase de salsa o baile típico', 'Una hora en grupo', P, [30000, 120000, 60000], ['cultura']),
  uc('CUL-008', 'cultura', 'Visita a comunidad indígena', 'Con guía de la comunidad y aporte incluido', P, [60000, 230000, 120000], ['cultura', 'naturaleza?']),
  uc('CUL-009', 'cultura', 'Tour de grafiti', 'Recorrido con guía local', P, [30000, 120000, 60000], ['cultura', 'tours?']),
  uc('CUL-010', 'cultura', 'Show folclórico con cena', 'Presentación y plato típico', P, [90000, 300000, 170000], ['cultura', 'hoteles?']),

  // ---------------- Alojamiento ----------------
  uc('ALO-001', 'alojamiento', 'Cama en hostal', 'Habitación compartida', PN, [35000, 100000, 60000], ['hoteles']),
  uc('ALO-002', 'alojamiento', 'Habitación sencilla', 'Para una persona', N, [80000, 260000, 140000], ['hoteles']),
  uc('ALO-003', 'alojamiento', 'Habitación doble', 'Para dos personas', N, [120000, 420000, 210000], ['hoteles']),
  uc('ALO-004', 'alojamiento', 'Habitación triple', 'Para tres personas', N, [160000, 520000, 280000], ['hoteles']),
  uc('ALO-005', 'alojamiento', 'Habitación familiar', 'Para cuatro o cinco personas', N, [200000, 680000, 360000], ['hoteles']),
  uc('ALO-006', 'alojamiento', 'Suite', 'Para dos personas, con sala o jacuzzi', N, [300000, 1300000, 580000], ['hoteles']),
  uc('ALO-007', 'alojamiento', 'Hotel todo incluido', 'Habitación, comidas y bebidas', PN, [220000, 750000, 400000], ['hoteles?']),
  uc('ALO-008', 'alojamiento', 'Apartamento turístico', 'Para cuatro personas, con cocina', N, [160000, 650000, 310000], ['hoteles', 'fincas?']),
  uc('ALO-009', 'alojamiento', 'Cabaña', 'Para dos a cuatro personas', N, [150000, 580000, 280000], ['fincas']),
  uc('ALO-010', 'alojamiento', 'Glamping para dos', 'Con desayuno', N, [220000, 850000, 400000], ['fincas']),
  uc('ALO-011', 'alojamiento', 'Glamping con jacuzzi', 'Para dos, con desayuno', N, [350000, 1200000, 600000], ['fincas']),
  uc('ALO-012', 'alojamiento', 'Finca completa hasta 10 personas', 'Con piscina y cocina', N, [500000, 2000000, 950000], ['fincas']),
  uc('ALO-013', 'alojamiento', 'Finca completa hasta 20 personas', 'Con piscina y cocina', N, [900000, 3800000, 1800000], ['fincas']),
  uc('ALO-014', 'alojamiento', 'Habitación en finca o posada', 'Para dos personas, con desayuno', N, [110000, 380000, 200000], ['fincas']),
  uc('ALO-015', 'alojamiento', 'Zona de camping', 'Espacio, baños y zona para cocinar', PN, [20000, 75000, 38000], ['fincas', 'naturaleza?']),
  uc('ALO-016', 'alojamiento', 'Carpa con dotación', 'Carpa, colchoneta y cobijas para dos', N, [60000, 190000, 105000], ['fincas', 'naturaleza?']),
  uc('ALO-017', 'alojamiento', 'Hamaca', 'Con toldillo y casillero', PN, [25000, 90000, 48000], ['fincas?', 'hoteles?']),
  uc('ALO-018', 'alojamiento', 'Persona adicional', 'Cama o colchoneta en la misma habitación', PN, [30000, 130000, 65000], ['hoteles', 'fincas']),
  uc('ALO-019', 'alojamiento', 'Mascota', 'Hospedaje y aseo', N, [20000, 90000, 45000], ['hoteles?', 'fincas']),

  // ---------------- Transporte ----------------
  uc('TRA-001', 'transporte', 'Traslado aeropuerto y hotel', 'Un trayecto en automóvil, hasta 4 personas', 'por trayecto', [40000, 180000, 85000], ['transporte', 'hoteles', 'agencias?'], { costo: 'TRANSPORT' }),
  uc('TRA-002', 'transporte', 'Traslado aeropuerto en van', 'Un trayecto, hasta 10 personas', 'por trayecto', [100000, 350000, 190000], ['transporte', 'agencias?'], { costo: 'TRANSPORT' }),
  uc('TRA-003', 'transporte', 'Automóvil con conductor', 'Hasta 4 personas, ocho horas en la ciudad', 'por día', [280000, 700000, 420000], ['transporte'], { costo: 'TRANSPORT' }),
  uc('TRA-004', 'transporte', 'Van con conductor', 'Hasta 12 personas, ocho a diez horas', 'por día', [450000, 1200000, 700000], ['transporte', 'grupos?'], { costo: 'TRANSPORT' }),
  uc('TRA-005', 'transporte', 'Buseta con conductor', 'Hasta 25 personas', 'por día', [800000, 2000000, 1250000], ['transporte', 'grupos?'], { costo: 'TRANSPORT' }),
  uc('TRA-006', 'transporte', 'Bus con conductor', 'Hasta 40 personas', 'por día', [1200000, 3200000, 1900000], ['transporte', 'grupos'], { costo: 'TRANSPORT' }),
  uc('TRA-007', 'transporte', 'Camioneta 4x4 con conductor', 'Hasta 4 personas, vías sin pavimentar', 'por día', [450000, 1300000, 750000], ['transporte'], { costo: 'TRANSPORT' }),
  uc('TRA-008', 'transporte', 'Hora adicional del vehículo', 'Después de la jornada contratada', 'por hora', [35000, 160000, 80000], ['transporte'], { costo: 'TRANSPORT' }),
  uc('TRA-009', 'transporte', 'Viaje a otra ciudad', 'Van con conductor, por cada kilómetro', 'por kilómetro', [3500, 10000, 6000], ['transporte'], { costo: 'TRANSPORT' }),
  uc('TRA-010', 'transporte', 'Lancha a la isla', 'Ida y regreso en lancha compartida', P, [60000, 220000, 120000], ['playas', 'transporte?', 'hoteles?'], { costo: 'TRANSPORT' }),
  uc('TRA-011', 'transporte', 'Chiva para grupo', 'Cuatro horas, hasta 40 personas', 'por servicio', [600000, 1900000, 1100000], ['transporte?', 'tours?', 'grupos?'], { costo: 'TRANSPORT' }),
  uc('TRA-012', 'transporte', 'Alquiler de bicicleta', 'Con casco y candado', 'por día', [30000, 120000, 60000], ['transporte?', 'hoteles?']),

  // ---------------- Guías ----------------
  uc('GUI-001', 'guias', 'Guía por medio día', 'Hasta cuatro horas, en español', 'por servicio', [120000, 350000, 200000], ['guias', 'tours?']),
  uc('GUI-002', 'guias', 'Guía por día completo', 'Hasta ocho horas, en español', 'por día', [200000, 550000, 330000], ['guias', 'tours?', 'grupos?']),
  uc('GUI-003', 'guias', 'Guía bilingüe por medio día', 'Hasta cuatro horas, en inglés u otro idioma', 'por servicio', [180000, 520000, 300000], ['guias']),
  uc('GUI-004', 'guias', 'Guía bilingüe por día completo', 'Hasta ocho horas, en inglés u otro idioma', 'por día', [300000, 850000, 480000], ['guias']),
  uc('GUI-005', 'guias', 'Hora adicional de guía', 'Después de la jornada contratada', 'por hora', [30000, 120000, 60000], ['guias']),
  uc('GUI-006', 'guias', 'Guía acompañante de viaje', 'Va con el grupo todo el recorrido', 'por día', [250000, 700000, 420000], ['guias', 'agencias?', 'grupos?']),
  uc('GUI-007', 'guias', 'Guía especializado', 'Aves, historia, arqueología o montaña', 'por día', [300000, 950000, 520000], ['guias', 'naturaleza?']),

  // ---------------- Grupos ----------------
  uc('GRU-001', 'grupos', 'Salida pedagógica de un día', 'Transporte, guía, refrigerio, almuerzo y seguro', P, [65000, 190000, 110000], ['grupos']),
  uc('GRU-002', 'grupos', 'Excursión escolar de varios días', 'Alojamiento, comidas, actividades y coordinador, por cada día', 'por persona y día', [180000, 480000, 290000], ['grupos']),
  uc('GRU-003', 'grupos', 'Integración empresarial de un día', 'Lugar, actividades, almuerzo y refrigerios', P, [110000, 350000, 190000], ['grupos', 'fincas?']),
  uc('GRU-004', 'grupos', 'Actividades de trabajo en equipo', 'Facilitador y materiales por medio día', P, [45000, 170000, 85000], ['grupos', 'aventura?']),
  uc('GRU-005', 'grupos', 'Coordinador de grupo', 'Acompañamiento y logística', 'por día', [180000, 520000, 300000], ['grupos', 'agencias?']),
  uc('GRU-006', 'grupos', 'Salón para reuniones', 'Con sonido y proyector', 'por día', [250000, 1300000, 580000], ['hoteles?', 'grupos?']),
  uc('GRU-007', 'grupos', 'Pasadía para adultos mayores', 'Transporte, almuerzo y acompañamiento', P, [75000, 220000, 125000], ['grupos?']),

  // ---------------- Extras ----------------
  uc('EXT-001', 'extras', 'Desayuno', 'En el alojamiento o en ruta', P, [12000, 48000, 22000], ['hoteles', 'fincas', 'grupos?']),
  uc('EXT-002', 'extras', 'Almuerzo', 'Plato, bebida y servicio', P, [22000, 85000, 38000], ['tours?', 'fincas', 'grupos', 'naturaleza?', 'playas?', 'hoteles?']),
  uc('EXT-003', 'extras', 'Cena', 'Plato, bebida y servicio', P, [25000, 110000, 48000], ['hoteles', 'fincas']),
  uc('EXT-004', 'extras', 'Refrigerio', 'Bebida y algo de comer', P, [8000, 28000, 14000], ['tours?', 'grupos', 'naturaleza']),
  uc('EXT-005', 'extras', 'Seguro de viaje', 'Asistencia médica, por todo el viaje', P, [8000, 70000, 25000], ['agencias', 'aventura', 'naturaleza', 'grupos', 'tours?']),
  uc('EXT-006', 'extras', 'Entrada a parque o atracción', 'La tarifa la fija cada lugar', P, [15000, 120000, 45000], ['tours', 'naturaleza', 'agencias?', 'guias?']),
  uc('EXT-007', 'extras', 'Tasa portuaria o de muelle', 'Se paga al embarcar', P, [10000, 45000, 25000], ['playas']),
  uc('EXT-008', 'extras', 'Decoración romántica', 'Pétalos, luces, globos y detalle', 'por habitación', [80000, 380000, 170000], ['hoteles', 'fincas']),
  uc('EXT-009', 'extras', 'Sesión de fotos', 'Una hora y fotos editadas', 'por sesión', [150000, 650000, 320000], ['tours?', 'playas?', 'fincas?']),
  uc('EXT-010', 'extras', 'Fogata', 'Leña, masmelos y acompañamiento', 'por grupo', [50000, 220000, 110000], ['fincas']),
  uc('EXT-011', 'extras', 'Masaje relajante', 'Una hora en el alojamiento', P, [80000, 260000, 140000], ['hoteles?', 'fincas?']),
  uc('EXT-012', 'extras', 'Pasadía en el hotel', 'Piscina, zonas comunes y almuerzo', P, [50000, 220000, 110000], ['hoteles', 'fincas?']),
  uc('EXT-013', 'extras', 'Aseo final de la propiedad', 'Limpieza al terminar la estadía', 'por estadía', [50000, 280000, 120000], ['fincas?', 'hoteles?']),
  uc('EXT-014', 'extras', 'Tarjeta SIM con datos', 'Para visitantes, con activación', 'por tarjeta', [20000, 90000, 45000], ['agencias?']),

  // ---------------- Ajustes ----------------
  ajuste('001', 'Viaje en temporada alta', 'Semana Santa, mitad de año, diciembre y enero', 'sobre el total', [10, 50, 25], TODAS),
  ajuste('002', 'Fin de semana o puente festivo', 'De viernes a domingo o lunes festivo', 'sobre el total', [5, 30, 15], opcional(TODAS)),
  ajuste('003', 'Servicio privado', 'Solo para tu grupo, sin otros viajeros', 'sobre el total', [20, 100, 40], ['tours', 'playas', 'naturaleza?', 'aventura?', 'cultura?', 'buceo?']),
  ajuste('004', 'Guía en otro idioma', 'Inglés, francés, alemán o portugués', 'por viaje', [80000, 380000, 170000], ['tours', 'playas?', 'naturaleza', 'cultura', 'aventura?', 'agencias?'], 'FIJO'),
  ajuste('005', 'Recogida en tu hotel', 'Ida y regreso dentro de la ciudad', 'por viaje', [20000, 140000, 60000], ['tours?', 'playas?', 'naturaleza?', 'aventura?', 'buceo?', 'cultura?'], 'FIJO'),
  ajuste('006', 'Viaje en menos de tres días', 'Reserva con poco tiempo', 'sobre el total', [5, 30, 10], opcional(TODAS)),
  // La app reconoce estos dos códigos (Frontend: src/lib/cotizar.ts)
  ajuste('009', 'Descuento para niños', 'De 3 a 11 años, sobre lo que se cobra por persona', 'por niño', [-50, -10, -30], opcional(TODAS.filter((s) => s !== 'transporte'))),
  ajuste('010', 'Descuento para grupos', 'Cuando van 10 personas o más', 'sobre el total', [-20, -5, -10], opcional(TODAS)),
]

export const FUENTES_TURISMO = { FUENTE_MERCADO, FUENTE_RECARGO }
