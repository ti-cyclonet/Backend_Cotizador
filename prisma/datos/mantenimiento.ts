/**
 * Sector mantenimiento · catálogo de unidades constructivas (UC)
 * -------------------------------------------------------------------------
 * Técnicos y talleres que reparan, instalan y mantienen equipos: aires,
 * neveras, electrodomésticos, computadores, celulares, televisores y
 * consolas, redes, carros, motos, camiones y buses, bicicletas y patinetas
 * eléctricas, latonería, instalaciones eléctricas, energía solar, agua,
 * piscinas, seguridad, ascensores, fumigación, jardinería, lavado de
 * muebles, arreglos locativos y equipos industriales.
 *
 * Preparado para Magenta (la app del técnico): cada especialidad dice a qué
 * tipo de equipo de Magenta corresponde (equipoMagenta, mismas claves que el
 * seed de Backend_Magenta) y cada unidad a qué tipo de costo de la orden de
 * trabajo va (costo: LABOR, PARTS, TRANSPORT u OTHER, el enum CostKind de
 * Magenta). Así una cotización aceptada se convierte en una orden de trabajo
 * con sus costos ya llenos. Donde Magenta aún no tiene el tipo de equipo se
 * usa 'otro' (y queda anotado cuál convendría crear).
 *
 * PRECIOS: rangos de referencia del mercado de servicio técnico en Colombia
 * (2026), estimados para arrancar. Son de mano de obra: los repuestos se
 * cotizan aparte porque dependen de la marca y el modelo.
 */
import type { UCDato } from './salud'

const FUENTE_MERCADO = 'Referencia de mercado de servicio técnico, Colombia 2026 (estimada; revisar)'
const FUENTE_RECARGO = 'Práctica común del mercado (estimada; revisar)'
/** Oficios sumados en diciembre de 2026: precio inicial que falta confirmar con el dueño de Kotiza. */
const FUENTE_NUEVA = 'Estimado inicial de Kotiza, diciembre 2026 (POR CONFIRMAR)'

export const sectorMantenimiento = {
  slug: 'mantenimiento',
  nombre: 'Mantenimiento y reparaciones',
  descripcion: 'Aires, electrodomésticos, computadores, vehículos de todo tipo, hogar y más',
  icono: 'Wrench',
  orden: 2,
  referencia: {
    manual: 'Mano de obra de servicio técnico; repuestos aparte',
    codificacion: 'Tipos de equipo de Magenta (app del técnico)',
  },
}

/** equipoMagenta: clave del tipo de equipo en Magenta (seed de Backend_Magenta). */
export const especialidadesMantenimiento = [
  { slug: 'climatizacion', nombre: 'Aires acondicionados', descripcion: 'Mantenimiento, instalación y recarga de gas', icono: 'AirVent', equipoMagenta: 'aire-acondicionado' },
  { slug: 'refrigeracion', nombre: 'Neveras y refrigeración', descripcion: 'Neveras, congeladores y cuartos fríos', icono: 'Refrigerator', equipoMagenta: 'otro' /* conviene crear 'nevera' en Magenta */ },
  { slug: 'electrodomesticos', nombre: 'Electrodomésticos', descripcion: 'Lavadoras, secadoras, estufas y hornos', icono: 'WashingMachine', equipoMagenta: 'otro' /* 'lavadora' */ },
  { slug: 'computo', nombre: 'Computadores e impresoras', descripcion: 'Mantenimiento, formateo, discos y redes', icono: 'Laptop', equipoMagenta: 'computador' },
  { slug: 'celulares', nombre: 'Celulares y tablets', descripcion: 'Pantallas, baterías y software', icono: 'Smartphone', equipoMagenta: 'otro' /* 'celular' */ },
  { slug: 'tv-audio', nombre: 'Televisores, audio y consolas', descripcion: 'Smart TV, sonido, consolas y soportes', icono: 'Tv', equipoMagenta: 'otro' /* 'televisor' */ },
  { slug: 'redes', nombre: 'Redes, wifi y casa inteligente', descripcion: 'Internet que llegue a toda la casa, cableado y domótica', icono: 'Wifi', equipoMagenta: 'otro' },
  { slug: 'vehiculos', nombre: 'Carros y camionetas', descripcion: 'Taller mecánico, frenos, aceite, llantas y diagnóstico', icono: 'Car', equipoMagenta: 'vehiculo' },
  { slug: 'motos', nombre: 'Motos', descripcion: 'Mantenimiento, aceite, frenos y arrastre', icono: 'Bike', equipoMagenta: 'vehiculo' },
  { slug: 'pesados', nombre: 'Camiones, buses y maquinaria', descripcion: 'Vehículos de carga, transporte y obra', icono: 'Truck', equipoMagenta: 'vehiculo' },
  { slug: 'micromovilidad', nombre: 'Bicicletas y patinetas eléctricas', descripcion: 'Bicis, patinetas y motos eléctricas', icono: 'Bike', equipoMagenta: 'vehiculo' },
  { slug: 'latoneria', nombre: 'Latonería y pintura', descripcion: 'Golpes, rayones, pintura y pulida', icono: 'SprayCan', equipoMagenta: 'vehiculo' },
  { slug: 'electricidad', nombre: 'Electricidad', descripcion: 'Puntos, tableros, plantas y paneles solares', icono: 'Zap', equipoMagenta: 'otro' /* 'planta-electrica' */ },
  { slug: 'solar', nombre: 'Energía solar', descripcion: 'Instalación y mantenimiento de paneles', icono: 'Sun', equipoMagenta: 'otro' /* 'panel-solar' */ },
  { slug: 'plomeria', nombre: 'Plomería', descripcion: 'Fugas, destapes, bombas y tanques', icono: 'Droplets', equipoMagenta: 'bomba-agua' },
  { slug: 'piscinas', nombre: 'Piscinas', descripcion: 'Limpieza, químicos y motobombas', icono: 'Waves', equipoMagenta: 'bomba-agua' },
  { slug: 'seguridad', nombre: 'Seguridad y accesos', descripcion: 'Cámaras, alarmas, puertas eléctricas y cerraduras', icono: 'Cctv', equipoMagenta: 'cctv' },
  { slug: 'ascensores', nombre: 'Ascensores', descripcion: 'Mantenimiento mensual y emergencias', icono: 'ArrowUpDown', equipoMagenta: 'ascensor' },
  { slug: 'locativo', nombre: 'Arreglos locativos', descripcion: 'Pintura, goteras, impermeabilización y carpintería', icono: 'PaintRoller', equipoMagenta: 'otro' },
  { slug: 'plagas', nombre: 'Fumigación y control de plagas', descripcion: 'Cucarachas, roedores, termitas y desinfección', icono: 'Bug', equipoMagenta: 'otro' },
  { slug: 'jardineria', nombre: 'Jardinería y poda', descripcion: 'Corte de césped, poda y mantenimiento de jardines', icono: 'Trees', equipoMagenta: 'otro' },
  { slug: 'lavado-muebles', nombre: 'Lavado de muebles y tapetes', descripcion: 'Sofás, colchones, tapetes y sillas de carro', icono: 'Sofa', equipoMagenta: 'otro' },
  { slug: 'industrial', nombre: 'Equipos industriales', descripcion: 'Compresores, motores y montacargas', icono: 'Factory', equipoMagenta: 'compresor-aire' },
]

export const categoriasMantenimiento = [
  { slug: 'aires', nombre: 'Aires acondicionados', descripcion: 'Mini split, central y cassette', icono: 'AirVent' },
  { slug: 'refrigeracion', nombre: 'Neveras y refrigeración', descripcion: 'Uso doméstico y comercial', icono: 'Refrigerator' },
  { slug: 'electrodomesticos', nombre: 'Electrodomésticos', descripcion: 'Lavado y cocina', icono: 'WashingMachine' },
  { slug: 'computo', nombre: 'Computadores e impresoras', descripcion: 'Equipos de oficina y hogar', icono: 'Laptop' },
  { slug: 'celulares', nombre: 'Celulares y tablets', descripcion: 'Reparación de equipos móviles', icono: 'Smartphone' },
  { slug: 'tv-audio', nombre: 'Televisores, audio y consolas', descripcion: 'Entretenimiento en casa', icono: 'Tv' },
  { slug: 'redes', nombre: 'Redes y casa inteligente', descripcion: 'Wifi, cableado y domótica', icono: 'Wifi' },
  { slug: 'vehiculos', nombre: 'Carros y camionetas', descripcion: 'Taller mecánico', icono: 'Car' },
  { slug: 'motos', nombre: 'Motos', descripcion: 'Taller de motos', icono: 'Bike' },
  { slug: 'pesados', nombre: 'Camiones, buses y maquinaria', descripcion: 'Vehículos pesados', icono: 'Truck' },
  { slug: 'micromovilidad', nombre: 'Bicicletas y patinetas eléctricas', descripcion: 'Movilidad liviana', icono: 'Bike' },
  { slug: 'latoneria', nombre: 'Latonería y pintura', descripcion: 'Carrocería', icono: 'SprayCan' },
  { slug: 'electricidad', nombre: 'Electricidad', descripcion: 'Instalaciones y energía', icono: 'Zap' },
  { slug: 'solar', nombre: 'Energía solar', descripcion: 'Paneles e inversores', icono: 'Sun' },
  { slug: 'plomeria', nombre: 'Plomería', descripcion: 'Agua y desagües', icono: 'Droplets' },
  { slug: 'piscinas', nombre: 'Piscinas', descripcion: 'Agua limpia y equipos', icono: 'Waves' },
  { slug: 'seguridad', nombre: 'Seguridad y accesos', descripcion: 'Cámaras, alarmas y puertas', icono: 'Cctv' },
  { slug: 'ascensores', nombre: 'Ascensores', descripcion: 'Edificios y conjuntos', icono: 'ArrowUpDown' },
  { slug: 'locativo', nombre: 'Arreglos locativos', descripcion: 'Casa, oficina y local', icono: 'PaintRoller' },
  { slug: 'plagas', nombre: 'Fumigación y plagas', descripcion: 'Casa, negocio y bodega', icono: 'Bug' },
  { slug: 'jardineria', nombre: 'Jardinería y poda', descripcion: 'Zonas verdes', icono: 'Trees' },
  { slug: 'lavado-muebles', nombre: 'Lavado de muebles y tapetes', descripcion: 'Limpieza profunda', icono: 'Sofa' },
  { slug: 'industrial', nombre: 'Equipos industriales', descripcion: 'Planta y bodega', icono: 'Factory' },
  { slug: 'recargos', nombre: 'Ajustes', descripcion: 'Visita, urgencia, horario y descuentos', icono: 'SlidersHorizontal' },
]

const TODAS = especialidadesMantenimiento.map((e) => e.slug)
/** Servicios que se hacen donde está el equipo: la visita viene marcada. */
const EN_SITIO = ['climatizacion', 'refrigeracion', 'electrodomesticos', 'redes', 'electricidad', 'solar', 'plomeria', 'piscinas', 'seguridad', 'ascensores', 'locativo', 'plagas', 'jardineria', 'lavado-muebles', 'industrial']

export const unidadesMantenimiento: UCDato[] = [
  // ---------------- Aires acondicionados ----------------
  { codigo: 'MAN-AIR-001', categoria: 'aires', cups: null, nombre: 'Mantenimiento de aire mini split hasta 12.000 BTU', resumen: 'Lavado de filtros, serpentines y drenaje; revisión de presión', unidad: 'por equipo', precio: [90000, 180000, 120000], especialidades: ['climatizacion'], duracionMin: 60 },
  { codigo: 'MAN-AIR-002', categoria: 'aires', cups: null, nombre: 'Mantenimiento de aire mini split de 18.000 a 24.000 BTU', resumen: 'Lavado completo de la unidad interior y exterior', unidad: 'por equipo', precio: [120000, 220000, 160000], especialidades: ['climatizacion'], duracionMin: 90 },
  { codigo: 'MAN-AIR-003', categoria: 'aires', cups: null, nombre: 'Mantenimiento de aire central o cassette', resumen: 'Equipos de techo, ductos y piso techo', unidad: 'por equipo', precio: [250000, 600000, 380000], especialidades: ['climatizacion?'], duracionMin: 150 },
  { codigo: 'MAN-AIR-004', categoria: 'aires', cups: null, nombre: 'Instalación de mini split hasta 12.000 BTU', resumen: 'Incluye 3 metros de tubería, vacío y arranque', unidad: 'por instalación', precio: [250000, 450000, 320000], especialidades: ['climatizacion'], duracionMin: 180 },
  { codigo: 'MAN-AIR-005', categoria: 'aires', cups: null, nombre: 'Instalación de mini split de 18.000 a 24.000 BTU', resumen: 'Incluye 3 metros de tubería, vacío y arranque', unidad: 'por instalación', precio: [320000, 600000, 420000], especialidades: ['climatizacion'], duracionMin: 240 },
  { codigo: 'MAN-AIR-006', categoria: 'aires', cups: null, nombre: 'Metro adicional de tubería', resumen: 'Cuando el equipo va más lejos de 3 metros', unidad: 'por metro', precio: [40000, 90000, 60000], especialidades: ['climatizacion?'], costo: 'PARTS' },
  { codigo: 'MAN-AIR-007', categoria: 'aires', cups: null, nombre: 'Recarga de gas refrigerante', resumen: 'Carga completa y prueba de enfriamiento', unidad: 'por equipo', precio: [120000, 280000, 180000], especialidades: ['climatizacion'], costo: 'PARTS' },
  { codigo: 'MAN-AIR-008', categoria: 'aires', cups: null, nombre: 'Reparación de fuga de gas', resumen: 'Búsqueda de la fuga y soldadura', unidad: 'por reparación', precio: [100000, 250000, 150000], especialidades: ['climatizacion'] },
  { codigo: 'MAN-AIR-009', categoria: 'aires', cups: null, nombre: 'Cambio de capacitor, tarjeta o ventilador', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [60000, 150000, 90000], especialidades: ['climatizacion?'] },
  { codigo: 'MAN-AIR-010', categoria: 'aires', cups: null, nombre: 'Desinstalación de aire', resumen: 'Recuperación del gas y retiro del equipo', unidad: 'por equipo', precio: [80000, 180000, 120000], especialidades: ['climatizacion?'] },

  // ---------------- Neveras y refrigeración ----------------
  { codigo: 'MAN-REF-001', categoria: 'refrigeracion', cups: null, nombre: 'Diagnóstico de nevera o congelador', resumen: 'Revisión y explicación de la falla', unidad: 'por equipo', precio: [40000, 80000, 50000], especialidades: ['refrigeracion'] },
  { codigo: 'MAN-REF-002', categoria: 'refrigeracion', cups: null, nombre: 'Mantenimiento de nevera', resumen: 'Limpieza del condensador, empaques y drenaje', unidad: 'por equipo', precio: [80000, 160000, 110000], especialidades: ['refrigeracion'], duracionMin: 90 },
  { codigo: 'MAN-REF-003', categoria: 'refrigeracion', cups: null, nombre: 'Recarga de gas de nevera', resumen: 'Carga, sellado y prueba de temperatura', unidad: 'por equipo', precio: [120000, 250000, 170000], especialidades: ['refrigeracion'], costo: 'PARTS' },
  { codigo: 'MAN-REF-004', categoria: 'refrigeracion', cups: null, nombre: 'Cambio de termostato, sensor o tarjeta', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [60000, 140000, 90000], especialidades: ['refrigeracion'] },
  { codigo: 'MAN-REF-005', categoria: 'refrigeracion', cups: null, nombre: 'Mantenimiento de cuarto frío o vitrina', resumen: 'Equipos comerciales de tiendas y restaurantes', unidad: 'por equipo', precio: [200000, 500000, 300000], especialidades: ['refrigeracion?'] },

  // ---------------- Electrodomésticos ----------------
  { codigo: 'MAN-ELE-001', categoria: 'electrodomesticos', cups: null, nombre: 'Diagnóstico de electrodoméstico', resumen: 'Revisión y explicación de la falla', unidad: 'por equipo', precio: [35000, 70000, 45000], especialidades: ['electrodomesticos'] },
  { codigo: 'MAN-ELE-002', categoria: 'electrodomesticos', cups: null, nombre: 'Mantenimiento de lavadora', resumen: 'Limpieza interna, mangueras y prueba de ciclos', unidad: 'por equipo', precio: [80000, 160000, 110000], especialidades: ['electrodomesticos'], duracionMin: 90 },
  { codigo: 'MAN-ELE-003', categoria: 'electrodomesticos', cups: null, nombre: 'Reparación de lavadora', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [90000, 200000, 130000], especialidades: ['electrodomesticos'] },
  { codigo: 'MAN-ELE-004', categoria: 'electrodomesticos', cups: null, nombre: 'Mantenimiento de secadora', resumen: 'Limpieza del ducto y revisión de la resistencia', unidad: 'por equipo', precio: [80000, 150000, 100000], especialidades: ['electrodomesticos?'] },
  { codigo: 'MAN-ELE-005', categoria: 'electrodomesticos', cups: null, nombre: 'Mantenimiento de estufa u horno a gas', resumen: 'Quemadores, válvulas y prueba de fugas', unidad: 'por equipo', precio: [70000, 150000, 95000], especialidades: ['electrodomesticos'] },
  { codigo: 'MAN-ELE-006', categoria: 'electrodomesticos', cups: null, nombre: 'Conversión de estufa a otro gas', resumen: 'De propano a gas natural o al revés', unidad: 'por equipo', precio: [80000, 160000, 110000], especialidades: ['electrodomesticos?'] },
  { codigo: 'MAN-ELE-007', categoria: 'electrodomesticos', cups: null, nombre: 'Reparación de microondas', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [50000, 120000, 70000], especialidades: ['electrodomesticos?'] },

  // ---------------- Computadores e impresoras ----------------
  { codigo: 'MAN-COM-001', categoria: 'computo', cups: null, nombre: 'Diagnóstico de computador', resumen: 'Revisión de hardware y software', unidad: 'por equipo', precio: [30000, 60000, 40000], especialidades: ['computo'] },
  { codigo: 'MAN-COM-002', categoria: 'computo', cups: null, nombre: 'Mantenimiento preventivo de computador', resumen: 'Limpieza interna, pasta térmica y revisión', unidad: 'por equipo', precio: [60000, 120000, 80000], especialidades: ['computo'], duracionMin: 90 },
  { codigo: 'MAN-COM-003', categoria: 'computo', cups: null, nombre: 'Formateo e instalación de sistema', resumen: 'Sistema limpio, controladores y programas básicos', unidad: 'por equipo', precio: [60000, 110000, 80000], especialidades: ['computo'], duracionMin: 120 },
  { codigo: 'MAN-COM-004', categoria: 'computo', cups: null, nombre: 'Cambio a disco SSD con copia de información', resumen: 'Mano de obra; el disco se cotiza aparte', unidad: 'por equipo', precio: [80000, 150000, 100000], especialidades: ['computo'] },
  { codigo: 'MAN-COM-005', categoria: 'computo', cups: null, nombre: 'Eliminación de virus y optimización', resumen: 'Limpieza de programas maliciosos y arranque más rápido', unidad: 'por equipo', precio: [40000, 90000, 60000], especialidades: ['computo'] },
  { codigo: 'MAN-COM-006', categoria: 'computo', cups: null, nombre: 'Recuperación de información', resumen: 'De discos o memorias dañadas', unidad: 'por equipo', precio: [100000, 400000, 180000], especialidades: ['computo?'] },
  { codigo: 'MAN-COM-007', categoria: 'computo', cups: null, nombre: 'Cambio de pantalla o teclado de portátil', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [60000, 130000, 80000], especialidades: ['computo?'] },
  { codigo: 'MAN-COM-008', categoria: 'computo', cups: null, nombre: 'Mantenimiento de impresora', resumen: 'Limpieza de cabezales, rodillos y calibración', unidad: 'por equipo', precio: [50000, 120000, 70000], especialidades: ['computo'] },
  { codigo: 'MAN-COM-009', categoria: 'computo', cups: null, nombre: 'Instalación de punto de red o wifi', resumen: 'Cableado, configuración y prueba', unidad: 'por punto', precio: [50000, 120000, 70000], especialidades: ['computo?', 'redes'] },
  { codigo: 'MAN-COM-010', categoria: 'computo', cups: null, nombre: 'Armado de computador de escritorio o gamer', resumen: 'Ensamble, cableado ordenado, sistema y pruebas; las piezas se cotizan aparte', unidad: 'por equipo', precio: [100000, 250000, 150000], especialidades: ['computo?'], duracionMin: 180, fuente: FUENTE_NUEVA },
  { codigo: 'MAN-COM-011', categoria: 'computo', cups: null, nombre: 'Ampliación de memoria RAM', resumen: 'Instalación y prueba; la memoria se cotiza aparte', unidad: 'por equipo', precio: [25000, 60000, 40000], especialidades: ['computo'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-COM-012', categoria: 'computo', cups: null, nombre: 'Reparación de portátil que no enciende', resumen: 'Revisión de board, carga y encendido; repuestos aparte', unidad: 'por reparación', precio: [80000, 250000, 140000], especialidades: ['computo'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-COM-013', categoria: 'computo', cups: null, nombre: 'Cambio de batería o pin de carga de portátil', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por equipo', precio: [40000, 90000, 60000], especialidades: ['computo'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-COM-014', categoria: 'computo', cups: null, nombre: 'Mantenimiento de Mac o MacBook', resumen: 'Limpieza interna, pasta térmica y revisión de batería', unidad: 'por equipo', precio: [90000, 200000, 130000], especialidades: ['computo?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-COM-015', categoria: 'computo', cups: null, nombre: 'Copia de seguridad en la nube', resumen: 'Configurar respaldo automático de fotos y documentos', unidad: 'por equipo', precio: [40000, 100000, 60000], especialidades: ['computo?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-COM-016', categoria: 'computo', cups: null, nombre: 'Soporte técnico remoto', resumen: 'Ayuda por conexión remota, sin visita', unidad: 'por hora', precio: [30000, 70000, 45000], especialidades: ['computo?'], fuente: FUENTE_NUEVA },

  // ---------------- Televisores, audio y consolas ----------------
  { codigo: 'MAN-TV-001', categoria: 'tv-audio', cups: null, nombre: 'Diagnóstico de televisor', resumen: 'Revisión y explicación de la falla', unidad: 'por equipo', precio: [30000, 70000, 45000], especialidades: ['tv-audio'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-TV-002', categoria: 'tv-audio', cups: null, nombre: 'Reparación de televisor (sin imagen o sin sonido)', resumen: 'Tarjeta, fuente o luces; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [80000, 250000, 140000], especialidades: ['tv-audio'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-TV-003', categoria: 'tv-audio', cups: null, nombre: 'Instalación de televisor en la pared', resumen: 'Soporte, nivelación y cables ocultos; el soporte se cotiza aparte', unidad: 'por equipo', precio: [50000, 120000, 70000], especialidades: ['tv-audio'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-TV-004', categoria: 'tv-audio', cups: null, nombre: 'Configuración de Smart TV y aplicaciones', resumen: 'Wifi, cuentas y canales', unidad: 'por equipo', precio: [30000, 70000, 45000], especialidades: ['tv-audio?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-TV-005', categoria: 'tv-audio', cups: null, nombre: 'Mantenimiento de consola de videojuegos', resumen: 'PlayStation, Xbox o Nintendo: limpieza interna y pasta térmica', unidad: 'por consola', precio: [60000, 150000, 90000], especialidades: ['tv-audio'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-TV-006', categoria: 'tv-audio', cups: null, nombre: 'Reparación de control o puerto HDMI de consola', resumen: 'Mano de obra; el repuesto se cotiza aparte', unidad: 'por reparación', precio: [50000, 150000, 80000], especialidades: ['tv-audio?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-TV-007', categoria: 'tv-audio', cups: null, nombre: 'Instalación de sonido o teatro en casa', resumen: 'Parlantes, barra de sonido y configuración', unidad: 'por sistema', precio: [80000, 200000, 120000], especialidades: ['tv-audio?'], fuente: FUENTE_NUEVA },

  // ---------------- Redes y casa inteligente ----------------
  { codigo: 'MAN-RED-001', categoria: 'redes', cups: null, nombre: 'Wifi en toda la casa', resumen: 'Repetidores o sistema mesh instalados y configurados; equipos aparte', unidad: 'por inmueble', precio: [80000, 200000, 120000], especialidades: ['redes'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-RED-002', categoria: 'redes', cups: null, nombre: 'Revisión de internet lento', resumen: 'Diagnóstico del router, señal y equipos conectados', unidad: 'por visita', precio: [40000, 100000, 60000], especialidades: ['redes'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-RED-003', categoria: 'redes', cups: null, nombre: 'Cableado de red para oficina', resumen: 'Puntos de red, rack y certificación', unidad: 'por punto', precio: [60000, 150000, 90000], especialidades: ['redes?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-RED-004', categoria: 'redes', cups: null, nombre: 'Instalación de dispositivos inteligentes', resumen: 'Bombillos, enchufes, timbres o cerraduras con app', unidad: 'por dispositivo', precio: [30000, 80000, 45000], especialidades: ['redes?'], fuente: FUENTE_NUEVA },

  // ---------------- Celulares y tablets ----------------
  { codigo: 'MAN-CEL-001', categoria: 'celulares', cups: null, nombre: 'Diagnóstico de celular o tablet', resumen: 'Revisión y explicación de la falla', unidad: 'por equipo', precio: [15000, 40000, 25000], especialidades: ['celulares'] },
  { codigo: 'MAN-CEL-002', categoria: 'celulares', cups: null, nombre: 'Cambio de pantalla', resumen: 'Mano de obra; la pantalla se cotiza aparte', unidad: 'por equipo', precio: [50000, 120000, 70000], especialidades: ['celulares'] },
  { codigo: 'MAN-CEL-003', categoria: 'celulares', cups: null, nombre: 'Cambio de batería', resumen: 'Mano de obra; la batería se cotiza aparte', unidad: 'por equipo', precio: [30000, 80000, 45000], especialidades: ['celulares'] },
  { codigo: 'MAN-CEL-004', categoria: 'celulares', cups: null, nombre: 'Cambio de pin de carga', resumen: 'Cuando el celular no carga bien', unidad: 'por equipo', precio: [30000, 70000, 45000], especialidades: ['celulares'] },
  { codigo: 'MAN-CEL-005', categoria: 'celulares', cups: null, nombre: 'Actualización o restauración de software', resumen: 'Sistema lento, bloqueado o con fallas', unidad: 'por equipo', precio: [30000, 80000, 50000], especialidades: ['celulares?'] },

  // ---------------- Carros ----------------
  { codigo: 'MAN-VEH-001', categoria: 'vehiculos', cups: null, nombre: 'Diagnóstico con escáner', resumen: 'Lectura de fallas del computador del carro', unidad: 'por vehículo', precio: [50000, 120000, 80000], especialidades: ['vehiculos'] },
  { codigo: 'MAN-VEH-002', categoria: 'vehiculos', cups: null, nombre: 'Cambio de aceite y filtro', resumen: 'Mano de obra; aceite y filtro se cotizan aparte', unidad: 'por vehículo', precio: [50000, 150000, 70000], especialidades: ['vehiculos'], duracionMin: 45 },
  { codigo: 'MAN-VEH-003', categoria: 'vehiculos', cups: null, nombre: 'Sincronización', resumen: 'Bujías, filtros, limpieza de inyectores y ajuste', unidad: 'por vehículo', precio: [150000, 350000, 220000], especialidades: ['vehiculos'], duracionMin: 180 },
  { codigo: 'MAN-VEH-004', categoria: 'vehiculos', cups: null, nombre: 'Revisión y cambio de pastillas de freno', resumen: 'Mano de obra por eje; las pastillas se cotizan aparte', unidad: 'por eje', precio: [60000, 150000, 90000], especialidades: ['vehiculos'] },
  { codigo: 'MAN-VEH-005', categoria: 'vehiculos', cups: null, nombre: 'Alineación y balanceo', resumen: 'Las cuatro llantas', unidad: 'por vehículo', precio: [60000, 140000, 90000], especialidades: ['vehiculos'] },
  { codigo: 'MAN-VEH-006', categoria: 'vehiculos', cups: null, nombre: 'Mantenimiento por kilometraje', resumen: 'Revisión general según el manual del carro', unidad: 'por vehículo', precio: [180000, 450000, 280000], especialidades: ['vehiculos'] },
  { codigo: 'MAN-VEH-007', categoria: 'vehiculos', cups: null, nombre: 'Prerrevisión técnico-mecánica', resumen: 'Revisión antes de ir al centro de diagnóstico', unidad: 'por vehículo', precio: [40000, 100000, 60000], especialidades: ['vehiculos?'] },
  { codigo: 'MAN-VEH-008', categoria: 'vehiculos', cups: null, nombre: 'Aire acondicionado del carro', resumen: 'Revisión, limpieza y recarga de gas', unidad: 'por vehículo', precio: [120000, 280000, 180000], especialidades: ['vehiculos?'] },
  { codigo: 'MAN-VEH-009', categoria: 'vehiculos', cups: null, nombre: 'Cambio de batería', resumen: 'Mano de obra y prueba del alternador', unidad: 'por vehículo', precio: [20000, 60000, 35000], especialidades: ['vehiculos?'] },
  { codigo: 'MAN-VEH-010', categoria: 'vehiculos', cups: null, nombre: 'Montaje y despinche de llantas', resumen: 'Desmonte, reparación o montaje y calibración', unidad: 'por llanta', precio: [10000, 30000, 15000], especialidades: ['vehiculos'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-VEH-011', categoria: 'vehiculos', cups: null, nombre: 'Revisión de suspensión y dirección', resumen: 'Amortiguadores, terminales y bujes; repuestos aparte', unidad: 'por vehículo', precio: [60000, 150000, 90000], especialidades: ['vehiculos'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-VEH-012', categoria: 'vehiculos', cups: null, nombre: 'Cambio de kit de embrague', resumen: 'Mano de obra; el kit se cotiza aparte', unidad: 'por vehículo', precio: [300000, 700000, 450000], especialidades: ['vehiculos?'], duracionMin: 360, fuente: FUENTE_NUEVA },
  { codigo: 'MAN-VEH-013', categoria: 'vehiculos', cups: null, nombre: 'Revisión eléctrica del carro', resumen: 'Luces, arranque, alternador y cableado', unidad: 'por vehículo', precio: [50000, 150000, 80000], especialidades: ['vehiculos'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-VEH-014', categoria: 'vehiculos', cups: null, nombre: 'Mantenimiento de carro híbrido o eléctrico', resumen: 'Revisión de batería de alto voltaje, frenos y refrigeración', unidad: 'por vehículo', precio: [200000, 500000, 300000], especialidades: ['vehiculos?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-VEH-015', categoria: 'vehiculos', cups: null, nombre: 'Lavado de motor', resumen: 'Lavado en seco o a vapor, protegiendo la parte eléctrica', unidad: 'por vehículo', precio: [30000, 80000, 50000], especialidades: ['vehiculos?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-VEH-016', categoria: 'vehiculos', cups: null, nombre: 'Revisión antes de comprar un carro usado', resumen: 'Motor, chasis, escáner y prueba de ruta', unidad: 'por vehículo', precio: [80000, 200000, 120000], especialidades: ['vehiculos?'], fuente: FUENTE_NUEVA },

  // ---------------- Motos ----------------
  { codigo: 'MAN-MOT-001', categoria: 'motos', cups: null, nombre: 'Mantenimiento general de moto', resumen: 'Revisión de motor, frenos, luces y arrastre', unidad: 'por moto', precio: [80000, 180000, 120000], especialidades: ['motos'], duracionMin: 120 },
  { codigo: 'MAN-MOT-002', categoria: 'motos', cups: null, nombre: 'Cambio de aceite de moto', resumen: 'Mano de obra; el aceite se cotiza aparte', unidad: 'por moto', precio: [15000, 40000, 25000], especialidades: ['motos'] },
  { codigo: 'MAN-MOT-003', categoria: 'motos', cups: null, nombre: 'Cambio de kit de arrastre', resumen: 'Cadena, piñón y corona; el kit se cotiza aparte', unidad: 'por moto', precio: [30000, 70000, 45000], especialidades: ['motos'] },
  { codigo: 'MAN-MOT-004', categoria: 'motos', cups: null, nombre: 'Revisión de frenos de moto', resumen: 'Pastillas, bandas y líquido', unidad: 'por moto', precio: [25000, 60000, 35000], especialidades: ['motos'] },
  { codigo: 'MAN-MOT-005', categoria: 'motos', cups: null, nombre: 'Sincronización de moto', resumen: 'Carburador o inyección, bujía y filtro de aire', unidad: 'por moto', precio: [40000, 100000, 60000], especialidades: ['motos'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-MOT-006', categoria: 'motos', cups: null, nombre: 'Revisión eléctrica de moto', resumen: 'Luces, arranque, batería y regulador', unidad: 'por moto', precio: [25000, 70000, 40000], especialidades: ['motos?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-MOT-007', categoria: 'motos', cups: null, nombre: 'Montaje o despinche de llanta de moto', resumen: 'Desmonte, reparación y calibración', unidad: 'por llanta', precio: [8000, 25000, 12000], especialidades: ['motos'], fuente: FUENTE_NUEVA },

  // ---------------- Camiones, buses y maquinaria ----------------
  { codigo: 'MAN-PES-001', categoria: 'pesados', cups: null, nombre: 'Diagnóstico con escáner de vehículo pesado', resumen: 'Camión, bus, buseta o volqueta', unidad: 'por vehículo', precio: [100000, 250000, 150000], especialidades: ['pesados'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PES-002', categoria: 'pesados', cups: null, nombre: 'Cambio de aceite y filtros de vehículo pesado', resumen: 'Mano de obra; aceite y filtros se cotizan aparte', unidad: 'por vehículo', precio: [80000, 200000, 120000], especialidades: ['pesados'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PES-003', categoria: 'pesados', cups: null, nombre: 'Mantenimiento de frenos de aire', resumen: 'Bandas, campanas, válvulas y compresor', unidad: 'por eje', precio: [150000, 400000, 250000], especialidades: ['pesados'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PES-004', categoria: 'pesados', cups: null, nombre: 'Mantenimiento preventivo de flota', resumen: 'Revisión general programada de cada vehículo', unidad: 'por vehículo', precio: [300000, 800000, 450000], especialidades: ['pesados'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PES-005', categoria: 'pesados', cups: null, nombre: 'Mantenimiento de maquinaria amarilla', resumen: 'Retroexcavadora, minicargador o similar: hidráulico y motor', unidad: 'por equipo', precio: [400000, 1200000, 700000], especialidades: ['pesados?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PES-006', categoria: 'pesados', cups: null, nombre: 'Mantenimiento de tractor o maquinaria agrícola', resumen: 'Motor, hidráulico, toma de fuerza y engrase', unidad: 'por equipo', precio: [300000, 900000, 500000], especialidades: ['pesados?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PES-007', categoria: 'pesados', cups: null, nombre: 'Auxilio mecánico en carretera', resumen: 'El mecánico va hasta el vehículo varado', unidad: 'por servicio', precio: [150000, 450000, 250000], especialidades: ['pesados?', 'vehiculos?'], costo: 'TRANSPORT', fuente: FUENTE_NUEVA },

  // ---------------- Bicicletas y patinetas eléctricas ----------------
  { codigo: 'MAN-BIC-001', categoria: 'micromovilidad', cups: null, nombre: 'Mantenimiento general de bicicleta', resumen: 'Limpieza, ajuste de cambios y frenos, lubricación', unidad: 'por bicicleta', precio: [40000, 100000, 60000], especialidades: ['micromovilidad'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-BIC-002', categoria: 'micromovilidad', cups: null, nombre: 'Mantenimiento de patineta o bicicleta eléctrica', resumen: 'Batería, motor, frenos y conexiones', unidad: 'por equipo', precio: [60000, 150000, 90000], especialidades: ['micromovilidad'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-BIC-003', categoria: 'micromovilidad', cups: null, nombre: 'Diagnóstico de batería o controlador eléctrico', resumen: 'Cuando no carga, no enciende o dura poco', unidad: 'por equipo', precio: [30000, 80000, 50000], especialidades: ['micromovilidad'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-BIC-004', categoria: 'micromovilidad', cups: null, nombre: 'Cambio de llanta o neumático', resumen: 'Mano de obra; la llanta se cotiza aparte', unidad: 'por llanta', precio: [10000, 35000, 20000], especialidades: ['micromovilidad'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-BIC-005', categoria: 'micromovilidad', cups: null, nombre: 'Ajuste de frenos y cambios', resumen: 'Frenos de disco o de banda y cambios', unidad: 'por bicicleta', precio: [15000, 40000, 25000], especialidades: ['micromovilidad?'], fuente: FUENTE_NUEVA },

  // ---------------- Latonería y pintura ----------------
  { codigo: 'MAN-LAT-001', categoria: 'latoneria', cups: null, nombre: 'Latonería y pintura por pieza', resumen: 'Puerta, bómper, guardabarro o capó', unidad: 'por pieza', precio: [250000, 600000, 380000], especialidades: ['latoneria'], duracionMin: 1440, fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAT-002', categoria: 'latoneria', cups: null, nombre: 'Sacado de golpe sin pintura', resumen: 'Abolladuras pequeñas donde la pintura no se dañó', unidad: 'por golpe', precio: [80000, 250000, 140000], especialidades: ['latoneria'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAT-003', categoria: 'latoneria', cups: null, nombre: 'Pulida y brillada', resumen: 'Quita rayones superficiales y devuelve el brillo', unidad: 'por vehículo', precio: [120000, 300000, 180000], especialidades: ['latoneria'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAT-004', categoria: 'latoneria', cups: null, nombre: 'Retoque de rayón', resumen: 'Rayones que llegan a la pintura', unidad: 'por zona', precio: [60000, 180000, 100000], especialidades: ['latoneria'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAT-005', categoria: 'latoneria', cups: null, nombre: 'Restauración de farolas', resumen: 'Pulido y sellado de farolas opacas', unidad: 'por par', precio: [60000, 150000, 90000], especialidades: ['latoneria?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAT-006', categoria: 'latoneria', cups: null, nombre: 'Pintura general del vehículo', resumen: 'Preparación, pintura y brillo de todo el carro', unidad: 'por vehículo', precio: [2500000, 6000000, 3800000], especialidades: ['latoneria?'], fuente: FUENTE_NUEVA },

  // ---------------- Electricidad ----------------
  { codigo: 'MAN-ELC-001', categoria: 'electricidad', cups: null, nombre: 'Visita y diagnóstico eléctrico', resumen: 'Revisión de la falla y presupuesto', unidad: 'por visita', precio: [40000, 90000, 60000], especialidades: ['electricidad'] },
  { codigo: 'MAN-ELC-002', categoria: 'electricidad', cups: null, nombre: 'Instalación de toma o interruptor', resumen: 'Punto nuevo o cambio de uno existente', unidad: 'por punto', precio: [40000, 90000, 60000], especialidades: ['electricidad'] },
  { codigo: 'MAN-ELC-003', categoria: 'electricidad', cups: null, nombre: 'Cambio de breaker o arreglo del tablero', resumen: 'Mano de obra; el material se cotiza aparte', unidad: 'por trabajo', precio: [60000, 180000, 100000], especialidades: ['electricidad'] },
  { codigo: 'MAN-ELC-004', categoria: 'electricidad', cups: null, nombre: 'Instalación de lámpara o ventilador de techo', resumen: 'Montaje, conexión y prueba', unidad: 'por equipo', precio: [40000, 100000, 60000], especialidades: ['electricidad'] },
  { codigo: 'MAN-ELC-005', categoria: 'electricidad', cups: null, nombre: 'Revisión general de la instalación eléctrica', resumen: 'Casa, oficina o local', unidad: 'por inmueble', precio: [120000, 300000, 180000], especialidades: ['electricidad?'] },
  { codigo: 'MAN-ELC-006', categoria: 'electricidad', cups: null, nombre: 'Mantenimiento de planta eléctrica', resumen: 'Aceite, filtros, batería y prueba con carga', unidad: 'por equipo', precio: [200000, 600000, 350000], especialidades: ['electricidad?', 'industrial?'] },
  { codigo: 'MAN-ELC-007', categoria: 'electricidad', cups: null, nombre: 'Mantenimiento de paneles solares', resumen: 'Limpieza de paneles y revisión del inversor', unidad: 'por sistema', precio: [150000, 400000, 250000], especialidades: ['electricidad?', 'solar'] },
  { codigo: 'MAN-ELC-008', categoria: 'electricidad', cups: null, nombre: 'Instalación de cargador para carro eléctrico', resumen: 'Circuito dedicado, protección y montaje; el cargador se cotiza aparte', unidad: 'por cargador', precio: [300000, 800000, 500000], especialidades: ['electricidad?', 'solar?'], fuente: FUENTE_NUEVA },

  // ---------------- Energía solar ----------------
  { codigo: 'MAN-SOL-001', categoria: 'solar', cups: null, nombre: 'Visita y estudio para energía solar', resumen: 'Revisión del techo, consumo y propuesta', unidad: 'por visita', precio: [50000, 150000, 80000], especialidades: ['solar'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-SOL-002', categoria: 'solar', cups: null, nombre: 'Instalación de panel solar', resumen: 'Montaje, conexión y puesta en marcha; los equipos se cotizan aparte', unidad: 'por panel', precio: [80000, 200000, 120000], especialidades: ['solar'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-SOL-003', categoria: 'solar', cups: null, nombre: 'Revisión de inversor y baterías', resumen: 'Fallas, rendimiento y conexiones', unidad: 'por sistema', precio: [100000, 300000, 180000], especialidades: ['solar'], fuente: FUENTE_NUEVA },

  // ---------------- Plomería ----------------
  { codigo: 'MAN-PLO-001', categoria: 'plomeria', cups: null, nombre: 'Visita y diagnóstico de plomería', resumen: 'Revisión de la falla y presupuesto', unidad: 'por visita', precio: [40000, 80000, 50000], especialidades: ['plomeria'] },
  { codigo: 'MAN-PLO-002', categoria: 'plomeria', cups: null, nombre: 'Destape de cañería o sifón', resumen: 'Lavamanos, lavaplatos, ducha o sanitario', unidad: 'por punto', precio: [60000, 180000, 100000], especialidades: ['plomeria'] },
  { codigo: 'MAN-PLO-003', categoria: 'plomeria', cups: null, nombre: 'Reparación de fuga', resumen: 'Tubería, llave o conexión', unidad: 'por reparación', precio: [60000, 150000, 90000], especialidades: ['plomeria'] },
  { codigo: 'MAN-PLO-004', categoria: 'plomeria', cups: null, nombre: 'Instalación de grifería o sanitario', resumen: 'Mano de obra; el aparato se cotiza aparte', unidad: 'por aparato', precio: [50000, 130000, 80000], especialidades: ['plomeria'] },
  { codigo: 'MAN-PLO-005', categoria: 'plomeria', cups: null, nombre: 'Mantenimiento de bomba de agua', resumen: 'Sellos, presión, consumo y fugas', unidad: 'por equipo', precio: [120000, 300000, 180000], especialidades: ['plomeria'] },
  { codigo: 'MAN-PLO-006', categoria: 'plomeria', cups: null, nombre: 'Lavado y desinfección de tanque', resumen: 'Tanque elevado o subterráneo', unidad: 'por tanque', precio: [120000, 350000, 200000], especialidades: ['plomeria?'] },
  { codigo: 'MAN-PLO-007', categoria: 'plomeria', cups: null, nombre: 'Mantenimiento de calentador de agua', resumen: 'A gas o eléctrico', unidad: 'por equipo', precio: [80000, 180000, 120000], especialidades: ['plomeria?'] },

  // ---------------- Piscinas ----------------
  { codigo: 'MAN-PIS-001', categoria: 'piscinas', cups: null, nombre: 'Limpieza de piscina', resumen: 'Aspirado, cepillado, filtro y nivel de químicos', unidad: 'por visita', precio: [80000, 200000, 120000], especialidades: ['piscinas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PIS-002', categoria: 'piscinas', cups: null, nombre: 'Mantenimiento mensual de piscina', resumen: 'Visitas cada semana; los químicos se cotizan aparte', unidad: 'por mes', precio: [300000, 800000, 450000], especialidades: ['piscinas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PIS-003', categoria: 'piscinas', cups: null, nombre: 'Recuperación de agua verde', resumen: 'Tratamiento de choque hasta dejarla cristalina', unidad: 'por piscina', precio: [200000, 600000, 350000], especialidades: ['piscinas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PIS-004', categoria: 'piscinas', cups: null, nombre: 'Mantenimiento de motobomba y filtro', resumen: 'Sellos, arena del filtro y prueba', unidad: 'por equipo', precio: [120000, 300000, 180000], especialidades: ['piscinas?', 'plomeria?'], fuente: FUENTE_NUEVA },

  // ---------------- Seguridad y accesos ----------------
  { codigo: 'MAN-SEG-001', categoria: 'seguridad', cups: null, nombre: 'Mantenimiento de cámaras de seguridad', resumen: 'Limpieza, enfoque y prueba de grabación', unidad: 'por sistema', precio: [80000, 200000, 120000], especialidades: ['seguridad'] },
  { codigo: 'MAN-SEG-002', categoria: 'seguridad', cups: null, nombre: 'Instalación de cámara', resumen: 'Montaje, cableado y configuración', unidad: 'por cámara', precio: [60000, 150000, 90000], especialidades: ['seguridad'] },
  { codigo: 'MAN-SEG-003', categoria: 'seguridad', cups: null, nombre: 'Mantenimiento de puerta eléctrica', resumen: 'Motor, sensores y controles del portón', unidad: 'por puerta', precio: [120000, 280000, 170000], especialidades: ['seguridad'] },
  { codigo: 'MAN-SEG-004', categoria: 'seguridad', cups: null, nombre: 'Mantenimiento de alarma', resumen: 'Sensores, sirena y batería de respaldo', unidad: 'por sistema', precio: [70000, 160000, 100000], especialidades: ['seguridad?'] },
  { codigo: 'MAN-SEG-005', categoria: 'seguridad', cups: null, nombre: 'Cerrajería: apertura o cambio de guarda', resumen: 'Puertas de casa, oficina o local', unidad: 'por cerradura', precio: [40000, 120000, 70000], especialidades: ['seguridad?'] },

  // ---------------- Ascensores ----------------
  { codigo: 'MAN-ASC-001', categoria: 'ascensores', cups: null, nombre: 'Mantenimiento mensual de ascensor', resumen: 'Frenos, puertas, sensores y lubricación', unidad: 'por mes', precio: [350000, 900000, 550000], especialidades: ['ascensores'] },
  { codigo: 'MAN-ASC-002', categoria: 'ascensores', cups: null, nombre: 'Atención de emergencia de ascensor', resumen: 'Rescate o falla fuera del mantenimiento', unidad: 'por visita', precio: [150000, 400000, 250000], especialidades: ['ascensores'] },
  { codigo: 'MAN-ASC-003', categoria: 'ascensores', cups: null, nombre: 'Revisión antes de la certificación anual', resumen: 'Ajustes para pasar la inspección', unidad: 'por equipo', precio: [300000, 800000, 450000], especialidades: ['ascensores?'] },

  // ---------------- Arreglos locativos ----------------
  { codigo: 'MAN-LOC-001', categoria: 'locativo', cups: null, nombre: 'Hora de técnico de oficios varios', resumen: 'Arreglos pequeños en casa u oficina', unidad: 'por hora', precio: [25000, 60000, 35000], especialidades: ['locativo'] },
  { codigo: 'MAN-LOC-002', categoria: 'locativo', cups: null, nombre: 'Pintura de paredes', resumen: 'Mano de obra; la pintura se cotiza aparte', unidad: 'por m²', precio: [8000, 20000, 12000], especialidades: ['locativo'] },
  { codigo: 'MAN-LOC-003', categoria: 'locativo', cups: null, nombre: 'Impermeabilización de techo o terraza', resumen: 'Limpieza, sellado y manto', unidad: 'por m²', precio: [25000, 60000, 35000], especialidades: ['locativo'] },
  { codigo: 'MAN-LOC-004', categoria: 'locativo', cups: null, nombre: 'Reparación de gotera o filtración', resumen: 'Búsqueda del origen y sellado', unidad: 'por reparación', precio: [100000, 300000, 160000], especialidades: ['locativo'] },
  { codigo: 'MAN-LOC-005', categoria: 'locativo', cups: null, nombre: 'Arreglo de puertas, closets o muebles', resumen: 'Bisagras, rieles, chapas y ajustes', unidad: 'por trabajo', precio: [60000, 180000, 100000], especialidades: ['locativo?'] },
  { codigo: 'MAN-LOC-006', categoria: 'locativo', cups: null, nombre: 'Instalación de piso o enchape', resumen: 'Cerámica, porcelanato o piso laminado; material aparte', unidad: 'por m²', precio: [25000, 60000, 38000], especialidades: ['locativo?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LOC-007', categoria: 'locativo', cups: null, nombre: 'Instalación de drywall o cielo raso', resumen: 'Muros, divisiones y techos; material aparte', unidad: 'por m²', precio: [30000, 70000, 45000], especialidades: ['locativo?'], fuente: FUENTE_NUEVA },

  // ---------------- Fumigación y control de plagas ----------------
  { codigo: 'MAN-PLA-001', categoria: 'plagas', cups: null, nombre: 'Fumigación de casa o apartamento', resumen: 'Cucarachas, hormigas, pulgas y arañas', unidad: 'por inmueble', precio: [80000, 200000, 120000], especialidades: ['plagas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PLA-002', categoria: 'plagas', cups: null, nombre: 'Fumigación de negocio o bodega', resumen: 'Con certificado para la secretaría de salud', unidad: 'por m²', precio: [800, 2500, 1500], especialidades: ['plagas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PLA-003', categoria: 'plagas', cups: null, nombre: 'Control de roedores', resumen: 'Cebaderos, sellado de entradas y seguimiento', unidad: 'por servicio', precio: [100000, 300000, 180000], especialidades: ['plagas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PLA-004', categoria: 'plagas', cups: null, nombre: 'Tratamiento contra termitas o comején', resumen: 'Madera, muebles y estructuras', unidad: 'por servicio', precio: [150000, 500000, 280000], especialidades: ['plagas'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-PLA-005', categoria: 'plagas', cups: null, nombre: 'Desinfección de ambientes', resumen: 'Nebulización de espacios cerrados', unidad: 'por m²', precio: [500, 2000, 1000], especialidades: ['plagas?'], fuente: FUENTE_NUEVA },

  // ---------------- Jardinería y poda ----------------
  { codigo: 'MAN-JAR-001', categoria: 'jardineria', cups: null, nombre: 'Corte de césped', resumen: 'Guadaña o podadora y recolección', unidad: 'por m²', precio: [300, 1200, 600], especialidades: ['jardineria'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-JAR-002', categoria: 'jardineria', cups: null, nombre: 'Mantenimiento de jardín', resumen: 'Plantas, abono, deshierbe y riego', unidad: 'por visita', precio: [60000, 180000, 100000], especialidades: ['jardineria'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-JAR-003', categoria: 'jardineria', cups: null, nombre: 'Poda de árbol', resumen: 'Con retiro de ramas; árboles altos pueden subir de precio', unidad: 'por árbol', precio: [80000, 400000, 180000], especialidades: ['jardineria'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-JAR-004', categoria: 'jardineria', cups: null, nombre: 'Instalación de riego automático', resumen: 'Mangueras, aspersores y programador; materiales aparte', unidad: 'por zona', precio: [150000, 400000, 250000], especialidades: ['jardineria?'], fuente: FUENTE_NUEVA },

  // ---------------- Lavado de muebles y tapetes ----------------
  { codigo: 'MAN-LAV-001', categoria: 'lavado-muebles', cups: null, nombre: 'Lavado de sofá', resumen: 'Lavado a profundidad con inyección y succión', unidad: 'por puesto', precio: [20000, 50000, 30000], especialidades: ['lavado-muebles'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAV-002', categoria: 'lavado-muebles', cups: null, nombre: 'Lavado de colchón', resumen: 'Desinfección y control de ácaros', unidad: 'por colchón', precio: [50000, 120000, 75000], especialidades: ['lavado-muebles'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAV-003', categoria: 'lavado-muebles', cups: null, nombre: 'Lavado de tapete o alfombra', resumen: 'En el sitio o en planta', unidad: 'por m²', precio: [6000, 15000, 9000], especialidades: ['lavado-muebles'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAV-004', categoria: 'lavado-muebles', cups: null, nombre: 'Lavado de sillas de carro', resumen: 'Sillas, techo y alfombras del vehículo', unidad: 'por vehículo', precio: [80000, 200000, 120000], especialidades: ['lavado-muebles', 'vehiculos?'], fuente: FUENTE_NUEVA },
  { codigo: 'MAN-LAV-005', categoria: 'lavado-muebles', cups: null, nombre: 'Lavado de sillas de comedor u oficina', resumen: 'Tapizado o malla', unidad: 'por silla', precio: [10000, 30000, 18000], especialidades: ['lavado-muebles?'], fuente: FUENTE_NUEVA },

  // ---------------- Equipos industriales ----------------
  { codigo: 'MAN-IND-001', categoria: 'industrial', cups: null, nombre: 'Mantenimiento de compresor de aire', resumen: 'Purga, aceite, filtros y válvula de seguridad', unidad: 'por equipo', precio: [150000, 400000, 250000], especialidades: ['industrial'] },
  { codigo: 'MAN-IND-002', categoria: 'industrial', cups: null, nombre: 'Mantenimiento de motor eléctrico', resumen: 'Rodamientos, limpieza y prueba de consumo', unidad: 'por equipo', precio: [150000, 450000, 250000], especialidades: ['industrial'] },
  { codigo: 'MAN-IND-003', categoria: 'industrial', cups: null, nombre: 'Mantenimiento de montacargas', resumen: 'Hidráulico, frenos y revisión general', unidad: 'por equipo', precio: [250000, 700000, 400000], especialidades: ['industrial?'] },
  { codigo: 'MAN-IND-004', categoria: 'industrial', cups: null, nombre: 'Hora de técnico industrial', resumen: 'Trabajos en planta que se cobran por tiempo', unidad: 'por hora', precio: [50000, 120000, 80000], especialidades: ['industrial'] },

  // ---------------- Ajustes ----------------
  { codigo: 'MAN-REC-001', categoria: 'recargos', cups: null, nombre: 'Visita a domicilio', resumen: 'El técnico va hasta donde está el equipo', unidad: 'por visita', precio: [15000, 50000, 25000], especialidades: TODAS.map((s) => (EN_SITIO.includes(s) ? s : s + '?')), tipo: 'RECARGO', costo: 'TRANSPORT' },
  { codigo: 'MAN-REC-002', categoria: 'recargos', cups: null, nombre: 'Atención urgente el mismo día', resumen: 'Se atiende hoy, sin esperar turno', unidad: 'sobre el total', precio: [15, 40, 25], especialidades: TODAS.map((s) => s + '?'), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'MAN-REC-003', categoria: 'recargos', cups: null, nombre: 'Horario nocturno, domingo o festivo', resumen: 'Fuera del horario habitual', unidad: 'sobre el total', precio: [20, 50, 30], especialidades: TODAS.map((s) => s + '?'), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'MAN-REC-004', categoria: 'recargos', cups: null, nombre: 'Servicio fuera del perímetro urbano', resumen: 'Veredas, condominios campestres y municipios cercanos', unidad: 'por visita', precio: [20000, 80000, 40000], especialidades: TODAS.map((s) => s + '?'), tipo: 'RECARGO', costo: 'TRANSPORT' },
  { codigo: 'MAN-REC-005', categoria: 'recargos', cups: null, nombre: 'Descuento por varios equipos', resumen: 'Cuando el cliente pide tres o más', unidad: 'sobre el total', precio: [-20, -5, -10], especialidades: TODAS.map((s) => s + '?'), tipo: 'RECARGO', modo: 'PORCENTAJE' },
]

export const FUENTES_MANTENIMIENTO = { FUENTE_MERCADO, FUENTE_RECARGO }
