import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import config from './config/env.config.js';
import routes from './routes/index.js';
import { mountServiceRoutes, serviceCorsOrigin } from '#shared/middlewares/service-app.middleware.js';

const app = express();

app.use(cors({ origin: serviceCorsOrigin(config), credentials: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());

mountServiceRoutes(app, 'application-service', routes);

export default app;
