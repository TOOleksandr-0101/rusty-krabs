import express from 'express';
import { fileURLToPath } from 'node:url';
import logger from './middleware/logger.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import burgerRoutes from './routes/burgerRoutes.js';

const app = express();

const clientPath = fileURLToPath(
  new URL('../../client/', import.meta.url)
);

app.use(logger);
app.use(express.json());
app.use(express.static(clientPath));
app.use('/api/burgers', burgerRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
