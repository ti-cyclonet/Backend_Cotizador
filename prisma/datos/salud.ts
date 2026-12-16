/**
 * Sector salud · catálogo de unidades constructivas (UC)
 * -------------------------------------------------------------------------
 * Una unidad constructiva es la pieza mínima con precio con la que se arma
 * una cotización. La idea viene de dos lugares:
 *  - La CREG define "unidades constructivas" estándar para valorar redes
 *    eléctricas: cada activo se valora sumando UC con costo unitario.
 *  - El manual tarifario SOAT (MinSalud) valora cada servicio de salud en
 *    UVB y descompone la cirugía en componentes: honorarios del cirujano,
 *    del anestesiólogo y del ayudante, derechos de sala y materiales.
 *
 * Kotiza aplica esa idea a cualquier sector: el negocio elige sus UC, les
 * pone su precio, y la cotización del cliente es la suma de las UC que
 * aplican según sus respuestas (+ recargos).
 *
 * PRECIOS: rangos de referencia del mercado particular en Colombia (2026),
 * estimados para arrancar. No son la tarifa oficial SOAT: esa se carga
 * después desde la Circular Externa 047 de 2025 (tarifas en UVB).
 * CUPS: verificados contra la lista tabular (Anexo Técnico 2) de la
 * Resolución 2706 de 2025, vigente desde el 1 de enero de 2026. Quedan en
 * null los que no tienen un código único: teleconsulta y certificado (no
 * son procedimientos CUPS), consulta prioritaria, paquetes (perfil lipídico,
 * chequeo básico), los que dependen de la zona o del diente (radiografía de
 * extremidades, radiografía periapical, extracción, endodoncia), terapia de
 * pareja o familia (son dos códigos), plan de alimentación, componentes de
 * cirugía y recargos.
 */

export type TipoUC = 'SERVICIO' | 'COMPONENTE' | 'RECARGO'
export type ModoUC = 'FIJO' | 'PORCENTAJE'

export interface UCDato {
  codigo: string
  categoria: string
  cups: string | null
  nombre: string
  resumen: string
  unidad: string
  precio: [min: number, max: number, sugerido: number]
  /** slugs de especialidad; con "?" al final no viene marcada por defecto */
  especialidades: string[]
  tipo?: TipoUC
  modo?: ModoUC
  duracionMin?: number
  /** Tipo de costo en la orden de trabajo de Magenta (CostKind); por defecto LABOR */
  costo?: 'LABOR' | 'PARTS' | 'TRANSPORT' | 'OTHER'
  /** De dónde sale el precio, si no es la fuente general del sector */
  fuente?: string
}

const FUENTE_MERCADO = 'Referencia de mercado particular, Colombia 2026 (estimada; revisar)'
const FUENTE_RECARGO = 'Práctica común del mercado (estimada; revisar)'

export const sectorSalud = {
  slug: 'salud',
  nombre: 'Salud',
  descripcion: 'Consultorios, clínicas, laboratorios, odontología y terapias',
  icono: 'HeartPulse',
  orden: 1,
  referencia: {
    uvb: { valor: 12110, vigencia: 2026, norma: 'Resolución 3488 de 2025 (MinHacienda)' },
    manual: 'Manual tarifario SOAT indexado a UVB · Circular Externa 047 de 2025 (MinSalud)',
    codificacion: 'CUPS 2026 · Resolución 2706 de 2025 (MinSalud)',
  },
}

export const especialidadesSalud = [
  { slug: 'medicina-general', nombre: 'Medicina general', descripcion: 'Consultas, controles y certificados', icono: 'Stethoscope' },
  { slug: 'especialistas', nombre: 'Medicina especializada', descripcion: 'Pediatría, ginecología, medicina interna y más', icono: 'HeartPulse' },
  { slug: 'odontologia', nombre: 'Odontología', descripcion: 'Valoración, limpieza, resinas y tratamientos', icono: 'Smile' },
  { slug: 'laboratorio', nombre: 'Laboratorio clínico', descripcion: 'Exámenes de sangre, orina y paquetes', icono: 'FlaskConical' },
  { slug: 'imagenes', nombre: 'Imágenes diagnósticas', descripcion: 'Rayos X, ecografías y mamografías', icono: 'ScanLine' },
  { slug: 'fisioterapia', nombre: 'Fisioterapia', descripcion: 'Valoración, sesiones y rehabilitación', icono: 'Activity' },
  { slug: 'psicologia', nombre: 'Psicología', descripcion: 'Sesiones individuales, de pareja y familia', icono: 'Brain' },
  { slug: 'nutricion', nombre: 'Nutrición', descripcion: 'Consultas, controles y planes de alimentación', icono: 'Apple' },
  { slug: 'enfermeria', nombre: 'Enfermería', descripcion: 'Inyecciones, curaciones y procedimientos', icono: 'Syringe' },
  { slug: 'cirugia', nombre: 'Cirugía ambulatoria', descripcion: 'Procedimientos con sala, honorarios e insumos', icono: 'Scissors' },
]

export const categoriasSalud = [
  { slug: 'consultas', nombre: 'Consultas', descripcion: 'Atención con el profesional', icono: 'Stethoscope' },
  { slug: 'laboratorio', nombre: 'Laboratorio', descripcion: 'Exámenes clínicos', icono: 'FlaskConical' },
  { slug: 'imagenes', nombre: 'Imágenes', descripcion: 'Rayos X, ecografías y estudios', icono: 'ScanLine' },
  { slug: 'procedimientos', nombre: 'Procedimientos', descripcion: 'Atención en consultorio', icono: 'Syringe' },
  { slug: 'odontologia', nombre: 'Odontología', descripcion: 'Salud oral', icono: 'Smile' },
  { slug: 'terapias', nombre: 'Terapias', descripcion: 'Sesiones y planes', icono: 'Activity' },
  { slug: 'cirugia', nombre: 'Cirugía', descripcion: 'Componentes que suman el precio de una cirugía', icono: 'Scissors' },
  { slug: 'recargos', nombre: 'Ajustes', descripcion: 'Recargos y descuentos sobre el total', icono: 'SlidersHorizontal' },
]

const TODAS = especialidadesSalud.map((e) => e.slug)

export const unidadesSalud: UCDato[] = [
  // ---------------- Consultas ----------------
  { codigo: 'SAL-CON-001', categoria: 'consultas', cups: '890201', nombre: 'Consulta de medicina general', resumen: 'Valoración completa con el médico general', unidad: 'por consulta', precio: [60000, 120000, 80000], especialidades: ['medicina-general'], duracionMin: 20 },
  { codigo: 'SAL-CON-002', categoria: 'consultas', cups: '890301', nombre: 'Control de medicina general', resumen: 'Seguimiento de un tratamiento o de resultados', unidad: 'por consulta', precio: [40000, 80000, 60000], especialidades: ['medicina-general'], duracionMin: 15 },
  { codigo: 'SAL-CON-003', categoria: 'consultas', cups: null, nombre: 'Teleconsulta', resumen: 'Consulta por videollamada', unidad: 'por consulta', precio: [40000, 90000, 60000], especialidades: ['medicina-general?', 'especialistas?', 'psicologia?', 'nutricion?'], duracionMin: 20 },
  { codigo: 'SAL-CON-004', categoria: 'consultas', cups: null, nombre: 'Certificado médico', resumen: 'Certificado de salud, deportivo o laboral', unidad: 'por certificado', precio: [30000, 70000, 45000], especialidades: ['medicina-general'], duracionMin: 15 },
  { codigo: 'SAL-CON-005', categoria: 'consultas', cups: null, nombre: 'Consulta prioritaria', resumen: 'Atención el mismo día, sin cita previa', unidad: 'por consulta', precio: [80000, 160000, 110000], especialidades: ['medicina-general?'], duracionMin: 20 },
  { codigo: 'SAL-CON-006', categoria: 'consultas', cups: '890202', nombre: 'Consulta con especialista', resumen: 'Primera vez con el médico especialista', unidad: 'por consulta', precio: [120000, 250000, 160000], especialidades: ['especialistas', 'cirugia?'], duracionMin: 30 },
  { codigo: 'SAL-CON-007', categoria: 'consultas', cups: '890302', nombre: 'Control con especialista', resumen: 'Seguimiento con el especialista', unidad: 'por consulta', precio: [90000, 180000, 120000], especialidades: ['especialistas'], duracionMin: 20 },

  // ---------------- Laboratorio ----------------
  { codigo: 'SAL-LAB-001', categoria: 'laboratorio', cups: '902210', nombre: 'Hemograma completo', resumen: 'Glóbulos rojos, blancos y plaquetas', unidad: 'por examen', precio: [20000, 40000, 28000], especialidades: ['laboratorio', 'medicina-general?'] },
  { codigo: 'SAL-LAB-002', categoria: 'laboratorio', cups: '903841', nombre: 'Glicemia en ayunas', resumen: 'Nivel de azúcar en la sangre', unidad: 'por examen', precio: [10000, 22000, 14000], especialidades: ['laboratorio', 'medicina-general?'] },
  { codigo: 'SAL-LAB-003', categoria: 'laboratorio', cups: '903426', nombre: 'Hemoglobina glicosilada', resumen: 'Promedio del azúcar en los últimos 3 meses', unidad: 'por examen', precio: [40000, 75000, 52000], especialidades: ['laboratorio'] },
  { codigo: 'SAL-LAB-004', categoria: 'laboratorio', cups: null, nombre: 'Perfil lipídico', resumen: 'Colesterol total, HDL, LDL y triglicéridos', unidad: 'por examen', precio: [50000, 95000, 65000], especialidades: ['laboratorio', 'medicina-general?'] },
  { codigo: 'SAL-LAB-005', categoria: 'laboratorio', cups: '907106', nombre: 'Parcial de orina', resumen: 'Revisión general de la orina', unidad: 'por examen', precio: [12000, 25000, 16000], especialidades: ['laboratorio', 'medicina-general?'] },
  { codigo: 'SAL-LAB-006', categoria: 'laboratorio', cups: '903895', nombre: 'Creatinina', resumen: 'Cómo están funcionando los riñones', unidad: 'por examen', precio: [12000, 25000, 16000], especialidades: ['laboratorio'] },
  { codigo: 'SAL-LAB-007', categoria: 'laboratorio', cups: '904902', nombre: 'TSH (tiroides)', resumen: 'Funcionamiento de la tiroides', unidad: 'por examen', precio: [35000, 70000, 48000], especialidades: ['laboratorio'] },
  { codigo: 'SAL-LAB-008', categoria: 'laboratorio', cups: '906625', nombre: 'Prueba de embarazo en sangre', resumen: 'Resultado confiable desde los primeros días', unidad: 'por examen', precio: [25000, 50000, 35000], especialidades: ['laboratorio'] },
  { codigo: 'SAL-LAB-009', categoria: 'laboratorio', cups: '907002', nombre: 'Coprológico', resumen: 'Examen de materia fecal', unidad: 'por examen', precio: [12000, 25000, 16000], especialidades: ['laboratorio'] },
  { codigo: 'SAL-LAB-010', categoria: 'laboratorio', cups: null, nombre: 'Chequeo básico', resumen: 'Hemograma, glicemia, perfil lipídico y orina', unidad: 'por paquete', precio: [90000, 170000, 120000], especialidades: ['laboratorio'] },

  // ---------------- Imágenes ----------------
  { codigo: 'SAL-IMG-001', categoria: 'imagenes', cups: '871121', nombre: 'Radiografía de tórax', resumen: 'Pulmones y corazón en dos proyecciones', unidad: 'por estudio', precio: [50000, 110000, 70000], especialidades: ['imagenes'] },
  { codigo: 'SAL-IMG-002', categoria: 'imagenes', cups: null, nombre: 'Radiografía de extremidades', resumen: 'Brazo, mano, pierna o pie', unidad: 'por estudio', precio: [50000, 100000, 65000], especialidades: ['imagenes'] },
  { codigo: 'SAL-IMG-003', categoria: 'imagenes', cups: '881302', nombre: 'Ecografía de abdomen total', resumen: 'Hígado, vesícula, riñones y más', unidad: 'por estudio', precio: [100000, 220000, 140000], especialidades: ['imagenes'] },
  { codigo: 'SAL-IMG-004', categoria: 'imagenes', cups: '881431', nombre: 'Ecografía obstétrica', resumen: 'Control del embarazo', unidad: 'por estudio', precio: [90000, 180000, 120000], especialidades: ['imagenes', 'especialistas?'] },
  { codigo: 'SAL-IMG-005', categoria: 'imagenes', cups: '876802', nombre: 'Mamografía', resumen: 'Estudio de ambos senos', unidad: 'por estudio', precio: [120000, 230000, 160000], especialidades: ['imagenes'] },
  { codigo: 'SAL-IMG-006', categoria: 'imagenes', cups: '895101', nombre: 'Electrocardiograma', resumen: 'Actividad eléctrica del corazón', unidad: 'por estudio', precio: [40000, 90000, 60000], especialidades: ['imagenes', 'medicina-general?', 'especialistas?'] },

  // ---------------- Procedimientos ----------------
  { codigo: 'SAL-PRO-001', categoria: 'procedimientos', cups: '992990', nombre: 'Aplicación de inyección', resumen: 'Intramuscular o subcutánea', unidad: 'por aplicación', precio: [10000, 25000, 15000], especialidades: ['enfermeria', 'medicina-general?'], duracionMin: 10 },
  { codigo: 'SAL-PRO-002', categoria: 'procedimientos', cups: '869501', nombre: 'Curación simple', resumen: 'Limpieza y cubrimiento de una herida', unidad: 'por curación', precio: [30000, 60000, 40000], especialidades: ['enfermeria', 'medicina-general?'], duracionMin: 20 },
  { codigo: 'SAL-PRO-003', categoria: 'procedimientos', cups: '865101', nombre: 'Sutura de herida pequeña', resumen: 'Puntos en una herida de pocos centímetros', unidad: 'por procedimiento', precio: [80000, 180000, 120000], especialidades: ['enfermeria?', 'medicina-general?'], duracionMin: 30 },
  { codigo: 'SAL-PRO-004', categoria: 'procedimientos', cups: '869401', nombre: 'Retiro de puntos', resumen: 'Retiro de sutura y revisión', unidad: 'por procedimiento', precio: [30000, 60000, 40000], especialidades: ['enfermeria', 'medicina-general?'], duracionMin: 15 },
  { codigo: 'SAL-PRO-005', categoria: 'procedimientos', cups: '939402', nombre: 'Nebulización', resumen: 'Medicamento inhalado para respirar mejor', unidad: 'por sesión', precio: [25000, 50000, 35000], especialidades: ['enfermeria'], duracionMin: 20 },
  { codigo: 'SAL-PRO-006', categoria: 'procedimientos', cups: '892901', nombre: 'Toma de citología', resumen: 'Prevención de cáncer de cuello uterino', unidad: 'por procedimiento', precio: [40000, 85000, 55000], especialidades: ['especialistas?', 'enfermeria?'], duracionMin: 15 },
  { codigo: 'SAL-PRO-007', categoria: 'procedimientos', cups: '903883', nombre: 'Signos vitales y glucometría', resumen: 'Presión, pulso, temperatura y azúcar', unidad: 'por toma', precio: [10000, 25000, 15000], especialidades: ['enfermeria'], duracionMin: 10 },

  // ---------------- Odontología ----------------
  { codigo: 'SAL-ODO-001', categoria: 'odontologia', cups: '890203', nombre: 'Valoración odontológica', resumen: 'Revisión completa y plan de tratamiento', unidad: 'por consulta', precio: [40000, 80000, 50000], especialidades: ['odontologia'], duracionMin: 20 },
  { codigo: 'SAL-ODO-002', categoria: 'odontologia', cups: '997301', nombre: 'Limpieza dental', resumen: 'Profilaxis y retiro de sarro', unidad: 'por sesión', precio: [80000, 160000, 110000], especialidades: ['odontologia'], duracionMin: 40 },
  { codigo: 'SAL-ODO-003', categoria: 'odontologia', cups: '232102', nombre: 'Resina', resumen: 'Calza del color del diente', unidad: 'por diente', precio: [120000, 250000, 160000], especialidades: ['odontologia'], duracionMin: 40 },
  { codigo: 'SAL-ODO-004', categoria: 'odontologia', cups: null, nombre: 'Extracción simple', resumen: 'Retiro de un diente sin cirugía', unidad: 'por diente', precio: [100000, 200000, 140000], especialidades: ['odontologia'], duracionMin: 30 },
  { codigo: 'SAL-ODO-005', categoria: 'odontologia', cups: null, nombre: 'Endodoncia', resumen: 'Tratamiento de conducto de un diente', unidad: 'por diente', precio: [400000, 750000, 520000], especialidades: ['odontologia?'], duracionMin: 90 },
  { codigo: 'SAL-ODO-006', categoria: 'odontologia', cups: '237903', nombre: 'Blanqueamiento dental', resumen: 'En consultorio, una o dos sesiones', unidad: 'por tratamiento', precio: [600000, 1200000, 800000], especialidades: ['odontologia?'], duracionMin: 90 },
  { codigo: 'SAL-ODO-007', categoria: 'odontologia', cups: null, nombre: 'Radiografía periapical', resumen: 'Imagen de uno o dos dientes', unidad: 'por radiografía', precio: [20000, 45000, 30000], especialidades: ['odontologia'], duracionMin: 10 },

  // ---------------- Terapias ----------------
  { codigo: 'SAL-TER-001', categoria: 'terapias', cups: '890211', nombre: 'Valoración de fisioterapia', resumen: 'Evaluación y plan de rehabilitación', unidad: 'por valoración', precio: [60000, 110000, 80000], especialidades: ['fisioterapia'], duracionMin: 45 },
  { codigo: 'SAL-TER-002', categoria: 'terapias', cups: '931001', nombre: 'Sesión de fisioterapia', resumen: 'Terapia física personalizada', unidad: 'por sesión', precio: [50000, 95000, 65000], especialidades: ['fisioterapia'], duracionMin: 45 },
  { codigo: 'SAL-TER-003', categoria: 'terapias', cups: '939403', nombre: 'Terapia respiratoria', resumen: 'Ejercicios y manejo de la respiración', unidad: 'por sesión', precio: [50000, 90000, 60000], especialidades: ['fisioterapia?', 'enfermeria?'], duracionMin: 30 },
  { codigo: 'SAL-TER-004', categoria: 'terapias', cups: '943102', nombre: 'Sesión de psicología', resumen: 'Acompañamiento individual', unidad: 'por sesión', precio: [80000, 180000, 120000], especialidades: ['psicologia'], duracionMin: 50 },
  { codigo: 'SAL-TER-005', categoria: 'terapias', cups: null, nombre: 'Sesión de pareja o familia', resumen: 'Terapia con dos o más personas', unidad: 'por sesión', precio: [120000, 250000, 160000], especialidades: ['psicologia'], duracionMin: 60 },
  { codigo: 'SAL-TER-006', categoria: 'terapias', cups: '890206', nombre: 'Consulta de nutrición', resumen: 'Valoración, medidas y recomendaciones', unidad: 'por consulta', precio: [70000, 150000, 100000], especialidades: ['nutricion'], duracionMin: 40 },
  { codigo: 'SAL-TER-007', categoria: 'terapias', cups: '890306', nombre: 'Control de nutrición', resumen: 'Seguimiento de avances', unidad: 'por consulta', precio: [50000, 100000, 70000], especialidades: ['nutricion'], duracionMin: 30 },
  { codigo: 'SAL-TER-008', categoria: 'terapias', cups: null, nombre: 'Plan de alimentación', resumen: 'Menú personalizado para 4 semanas', unidad: 'por plan', precio: [60000, 150000, 90000], especialidades: ['nutricion?'] },

  // ---------------- Cirugía (componentes) ----------------
  { codigo: 'SAL-CIR-001', categoria: 'cirugia', cups: '890202', nombre: 'Consulta prequirúrgica', resumen: 'Valoración antes del procedimiento', unidad: 'por consulta', precio: [120000, 220000, 150000], especialidades: ['cirugia'], duracionMin: 30 },
  { codigo: 'SAL-CIR-002', categoria: 'cirugia', cups: null, nombre: 'Honorarios del cirujano', resumen: 'Según la complejidad del procedimiento', unidad: 'por procedimiento', precio: [400000, 1800000, 800000], especialidades: ['cirugia'], tipo: 'COMPONENTE' },
  { codigo: 'SAL-CIR-003', categoria: 'cirugia', cups: null, nombre: 'Honorarios del anestesiólogo', resumen: 'Anestesia y vigilancia durante el procedimiento', unidad: 'por procedimiento', precio: [250000, 900000, 450000], especialidades: ['cirugia'], tipo: 'COMPONENTE' },
  { codigo: 'SAL-CIR-004', categoria: 'cirugia', cups: null, nombre: 'Ayudante quirúrgico', resumen: 'Apoyo al cirujano', unidad: 'por procedimiento', precio: [120000, 450000, 220000], especialidades: ['cirugia?'], tipo: 'COMPONENTE' },
  { codigo: 'SAL-CIR-005', categoria: 'cirugia', cups: null, nombre: 'Derechos de sala', resumen: 'Uso del quirófano y su equipo', unidad: 'por procedimiento', precio: [300000, 1500000, 650000], especialidades: ['cirugia'], tipo: 'COMPONENTE' },
  { codigo: 'SAL-CIR-006', categoria: 'cirugia', cups: null, nombre: 'Materiales e insumos', resumen: 'Suturas, gasas, medicamentos y desechables', unidad: 'por procedimiento', precio: [100000, 900000, 300000], especialidades: ['cirugia'], tipo: 'COMPONENTE' },

  // ---------------- Ajustes ----------------
  { codigo: 'SAL-REC-001', categoria: 'recargos', cups: null, nombre: 'Atención a domicilio', resumen: 'El profesional va hasta la casa del paciente', unidad: 'por visita', precio: [40000, 120000, 70000], especialidades: ['medicina-general?', 'especialistas?', 'enfermeria', 'fisioterapia?'], tipo: 'RECARGO' },
  { codigo: 'SAL-REC-002', categoria: 'recargos', cups: null, nombre: 'Toma de muestras a domicilio', resumen: 'Recogemos las muestras en casa', unidad: 'por visita', precio: [20000, 50000, 30000], especialidades: ['laboratorio'], tipo: 'RECARGO' },
  { codigo: 'SAL-REC-003', categoria: 'recargos', cups: null, nombre: 'Horario nocturno o festivo', resumen: 'Atención fuera del horario habitual', unidad: 'sobre el total', precio: [15, 40, 25], especialidades: TODAS.map((s) => s + '?'), tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'SAL-REC-004', categoria: 'recargos', cups: null, nombre: 'Resultado prioritario', resumen: 'Resultados el mismo día', unidad: 'sobre el total', precio: [15, 35, 20], especialidades: ['laboratorio?', 'imagenes?'], tipo: 'RECARGO', modo: 'PORCENTAJE' },
  { codigo: 'SAL-REC-005', categoria: 'recargos', cups: null, nombre: 'Descuento por varios servicios', resumen: 'Cuando el cliente toma tres o más', unidad: 'sobre el total', precio: [-20, -5, -10], especialidades: TODAS.map((s) => s + '?'), tipo: 'RECARGO', modo: 'PORCENTAJE' },
]

/** Sectores que vienen después: se muestran como "próximamente". */
export const sectoresProximos = [
  { slug: 'belleza', nombre: 'Belleza y estética', descripcion: 'Spas, peluquerías y tratamientos', icono: 'Sparkles', orden: 3 },
  { slug: 'legal', nombre: 'Servicios legales', descripcion: 'Abogados, notarías y asesorías', icono: 'Scale', orden: 4 },
  { slug: 'construccion', nombre: 'Construcción', descripcion: 'Obras, reformas y acabados', icono: 'HardHat', orden: 5 },
  { slug: 'tecnologia', nombre: 'Tecnología', descripcion: 'Software, páginas web y desarrollo', icono: 'Code2', orden: 6 },
  { slug: 'eventos', nombre: 'Eventos', descripcion: 'Bodas, fiestas y empresariales', icono: 'PartyPopper', orden: 7 },
]

export const FUENTES = { FUENTE_MERCADO, FUENTE_RECARGO }
