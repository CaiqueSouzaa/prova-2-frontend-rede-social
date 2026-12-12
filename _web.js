import express from 'express';
import chalk from 'chalk';

import router from './routes/router.js';
import app from "./bootstrap/app.js";
import rabbit from './database/connections/rabbit.js';

/** Inicializador */
app();

/**
 * Os Controllers despacham Jobs (SyncElasticJob, SendNotificationJob): a conexão com o RabbitMQ abre uma vez,
 * na subida, e fica aberta. Assim dois dispatches ao mesmo tempo não abrem e fecham conexões um por cima do outro
 */
await rabbit.createChannel();

/** */
/** Iniciar roteador */
const web = express();

/** Registrar as Rotas */
web.use('/', router);

const port = process.env.NODE_WEB_PORT;

web.listen(port, () => {
    console.log(chalk.green(`Servidor node web rodando na porta ${port}`));
});
