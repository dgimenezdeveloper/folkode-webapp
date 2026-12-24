import 'dotenv/config';
import { app } from './src/app.js';
import { logger } from './src/lib/logger.js';
import { avisarSiFaltaConfiguracion } from './src/services/correo.service.js';

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Backend escuchando');
  avisarSiFaltaConfiguracion();
});
