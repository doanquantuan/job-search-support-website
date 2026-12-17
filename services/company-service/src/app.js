import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './config/env.config.js';
import routes from './routes/index.js';
import { mountServiceRoutes, serviceCorsOrigin } from '#shared/middlewares/service-app.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors({ origin: serviceCorsOrigin(config), credentials: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());

// Static files for uploaded licenses & media
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

mountServiceRoutes(app, 'company-service', routes);

export default app;
export { app };
