import 'dotenv/config'
import { app } from './app'

const PORT = Number(process.env.PORT) || 4400

app.listen(PORT, () => {
  console.log(`Kotiza API en http://localhost:${PORT}/api`)
})
