import 'dotenv/config'
import { app } from './app'
import { programarAvisos } from './lib/avisos'
import { programarMagenta } from './lib/magenta'

const PORT = Number(process.env.PORT) || 4400

// En producción no se arranca a medias: sin base no se guarda nada y sin la
// clave de Authoriza nadie puede iniciar sesión
if (process.env.NODE_ENV === 'production') {
  const faltan = ['DATABASE_URL', 'AUTHORIZA_JWT_SECRET', 'INTERNAL_API_KEY', 'AUTHORIZA_API_URL'].filter((v) => !process.env[v])
  if (faltan.length) {
    console.error(`Kotiza API no arranca: faltan ${faltan.join(', ')} (ver docs/DESPLIEGUE.md)`)
    process.exit(1)
  }
}

app.listen(PORT, () => {
  console.log(`Kotiza API en http://localhost:${PORT}/api`)
  programarAvisos()
  programarMagenta()
})
