import express from 'express';
import { fileURLToPath } from 'node:url';

const app = express();

const clientPath = fileURLToPath(
    new URL('../../client/', import.meta.url)
);

app.use(express.json());
app.use(express.static(clientPath));

export default app;