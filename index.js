// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration (Lupus Electronics LUPUSEC).
//
// SDK bootstrap only: the handlers are registered by src/app.js BEFORE
// connect(); the panel logic lives in src/ (lupusec.js, monitor.js, devices/).
//
// Environment variables provided by the Gladys supervisor (read by the SDK):
// GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { registerHandlers } from './src/app.js';

const gladys = new GladysIntegration();
const app = registerHandlers(gladys);

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  app.stop();
});

logger.info('Starting the Lupus Electronics LUPUSEC integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
