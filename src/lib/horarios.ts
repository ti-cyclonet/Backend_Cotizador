/**
 * Horas libres de la agenda. Sin base de datos: recibe la configuración del
 * negocio y lo que ya está ocupado, y dice qué horas se pueden pedir.
 *
 * Colombia no cambia de hora: siempre es UTC-5.
 */

export interface Franja { desde: string; hasta: string }

export interface ConfigAgenda {
  activa: boolean
  /** Día de la semana (0 = domingo … 6 = sábado) → franjas de atención */
  dias: Record<string, Franja[]>
  /** Cuántas citas atiende al mismo tiempo */
  cupos: number
  /** Cada cuántos minutos empieza una cita */
  paso: number
  /** Con cuántas horas de anticipación se puede pedir */
  anticipacion: number
  /** Hasta cuántos días hacia adelante */
  diasAdelante: number
  /** Minutos de un servicio que no trae duración */
  duracionBase: number
  /** Minutos que puso el negocio: código del servicio → minutos */
  duraciones: Record<string, number>
  /** Correos al negocio cuando le piden, cambian o cancelan una cita */
  avisos: boolean
}

export const AGENDA_INICIAL: ConfigAgenda = {
  activa: false,
  dias: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, [{ desde: '08:00', hasta: '12:00' }, { desde: '14:00', hasta: '18:00' }]])),
  cupos: 1, paso: 30, anticipacion: 2, diasAdelante: 30, duracionBase: 30, duraciones: {}, avisos: true,
}

export interface Intervalo { inicio: Date; fin: Date }

const MIN = 60_000
const DIA = 86_400_000
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const hora = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** '2027-01-15' + '08:30' en hora de Colombia */
export const instante = (fecha: string, h: string) => new Date(`${fecha}T${h}:00-05:00`)
/** Día de Colombia de un instante: 'AAAA-MM-DD' */
export const fechaCo = (d: Date | number) => new Date(new Date(d).getTime() - 5 * 3_600_000).toISOString().slice(0, 10)
/** Hora de Colombia de un instante: 'HH:MM' */
export const horaCo = (d: Date | number) => new Date(new Date(d).getTime() - 5 * 3_600_000).toISOString().slice(11, 16)
export const fechaValida = (f: string) => /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(instante(f, '00:00').getTime()) && fechaCo(instante(f, '00:00')) === f

const cruzan = (a: Intervalo, b: Intervalo) => a.inicio < b.fin && b.inicio < a.fin

/** ¿Cabe una cita más? Mira el momento más lleno de ese rato. */
export function hayCupo(x: Intervalo, citas: Intervalo[], cupos: number) {
  const juntas = citas.filter((c) => cruzan(x, c))
  if (juntas.length < cupos) return true
  const momentos = [x.inicio, ...juntas.map((c) => c.inicio).filter((i) => i > x.inicio)]
  return momentos.every((m) => juntas.filter((c) => c.inicio <= m && c.fin > m).length < cupos)
}

export interface UnidadDuracion { codigo: string; tipo: string; categoria: string; unidad: string; duracionMin: number | null }

/**
 * Minutos de la cita según los servicios elegidos.
 * - Un paquete de componentes (cirugía) dura lo de su parte más larga: van a la vez.
 * - Lo que se vende por sesiones se agenda de a una: 10 sesiones no son una cita de 10 horas.
 * - Nunca pasa de la franja más larga del negocio: si no, no habría ninguna hora para pedir.
 */
export function duracionCita(c: ConfigAgenda, unidades: UnidadDuracion[], servicios: { id: string; cantidad: number }[]) {
  const de = (u: UnidadDuracion) => c.duraciones[u.codigo] ?? u.duracionMin ?? c.duracionBase
  let total = 0
  for (const s of servicios) {
    if (s.id.startsWith('paquete:')) {
      const partes = unidades.filter((u) => u.tipo === 'COMPONENTE' && u.categoria === s.id.slice(8))
      if (partes.length) total += Math.max(...partes.map(de))
      continue
    }
    const u = unidades.find((x) => x.codigo === s.id && x.tipo === 'SERVICIO')
    if (u) total += de(u) * (/sesi[oó]n/i.test(u.unidad) ? 1 : s.cantidad)
  }
  const larga = Math.max(0, ...Object.values(c.dias).flat().map((f) => minutos(f.hasta) - minutos(f.desde)))
  return Math.min(Math.ceil((total || c.duracionBase) / 5) * 5, larga || 1440)
}

/** Días con sus horas libres, desde hoy. */
export function horasLibres(c: ConfigAgenda, duracion: number, citas: Intervalo[], bloqueos: Intervalo[], ahora = Date.now()) {
  const dias: { fecha: string; horas: string[] }[] = []
  const minimo = ahora + c.anticipacion * 60 * MIN
  for (let i = 0; i <= c.diasAdelante; i++) {
    const fecha = fechaCo(ahora + i * DIA)
    const semana = new Date(`${fecha}T12:00:00Z`).getUTCDay()
    const horas = new Set<string>()
    for (const f of c.dias[semana] ?? []) {
      for (let m = minutos(f.desde); m + duracion <= minutos(f.hasta); m += c.paso) {
        const inicio = instante(fecha, hora(m))
        if (inicio.getTime() < minimo) continue
        const x = { inicio, fin: new Date(inicio.getTime() + duracion * MIN) }
        if (bloqueos.some((b) => cruzan(x, b)) || !hayCupo(x, citas, c.cupos)) continue
        horas.add(hora(m))
      }
    }
    if (horas.size) dias.push({ fecha, horas: [...horas].sort() })
  }
  return dias
}
