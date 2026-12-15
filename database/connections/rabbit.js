import { configDotenv } from 'dotenv';
import { connect as amqpConnect } from 'amqplib';
import { sleep } from '../../utils/sleep.js';

// Job que falha volta para a fila até MAX_JOB_ATTEMPTS vezes; depois fica guardado na fila <fila>.failed
const MAX_JOB_ATTEMPTS = 3;
const RETRY_DELAY_SECONDS = 2;
const ATTEMPT_HEADER = 'x-attempt';

export default (() => {
    configDotenv({
        quiet: true
    });

    let connection = null;
    let channel = null;

    const isDocker = process.env.IS_DOCKER === 'true';
    const rabbitHost = process.env.RABBITMQ_HOST || (isDocker ? 'rabbitmq_host' : 'localhost');
    const rabbitPort = process.env.RABBITMQ_PORT || '5672';
    const rabbitUser = process.env.RABBITMQ_USER;
    const rabbitPassword = process.env.RABBITMQ_PASSWORD;

    const rabbitOptions = {
        protocol: 'amqp',
        hostname: rabbitHost,
        port: Number(rabbitPort),
        username: rabbitUser,
        password: rabbitPassword
    };

    // O RabbitMQ caiu ou reiniciou: canais, filas e assinaturas morreram com a conexão. O processo termina,
    // e o "restart" do compose sobe outro, que refaz tudo (o connect espera o RabbitMQ voltar)
    const handleLostConnection = () => {
        const isExpected = connection === null;

        if (isExpected) {
            return;
        }

        console.error('RabbitMQ: conexão perdida. Encerrando para o container subir de novo...');
        process.exit(1);
    };

    const connect = async () => {
        if (connection) {
            return connection;
        }

        const maxAttempts = 10;
        const retryDelaySeconds = 4;

        for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
            try {
                connection = await amqpConnect(rabbitOptions);
                connection.on('error', (error) => console.error('RabbitMQ:', error.message));
                connection.on('close', handleLostConnection);

                return connection;
            } catch (error) {
                if (attempt === maxAttempts) {
                    console.error(`RabbitMQ falhou após ${maxAttempts} tentativas. Host=${rabbitHost}:${rabbitPort}`);
                    throw error;
                }

                console.warn(`RabbitMQ conexão falhou (tentativa ${attempt}/${maxAttempts}), retry em ${retryDelaySeconds}s...`);
                await sleep(retryDelaySeconds);

                console.log(`Tentando conectar novamente ao RabbitMQ (tentativa ${attempt + 1}/${maxAttempts})...`);
            }
        }
    };

    const createChannel = async () => {
        if (!channel) {
            const conn = await connect();
            channel = await conn.createChannel();
        }
        return channel;
    };

    const isConnected = () => connection !== null;

    // Exchange explícito (o nome vem por parâmetro): fanout copia a mensagem para TODAS as filas ligadas
    const assertExchange = async (exchange, type = 'fanout', options = { durable: false }) => {
        const ch = await createChannel();
        await ch.assertExchange(exchange, type, options);
        return ch;
    };

    // Producer: publica no exchange; quem entrega é o fanout
    const notify = async (exchange, event, payload) => {
        const ch = await assertExchange(exchange);
        const message = Buffer.from(JSON.stringify({ event, payload }));

        return ch.publish(exchange, '', message);
    };

    // Consumer: cria uma fila DINÂMICA só deste processo (nome vazio, exclusive) e a liga ao exchange
    const subscribe = async (exchange, onNotification) => {
        const ch = await assertExchange(exchange);
        const { queue } = await ch.assertQueue('', { exclusive: true });

        await ch.bindQueue(queue, exchange, '');

        return ch.consume(queue, (msg) => {
            if (!msg) {
                return;
            }

            const { event, payload } = JSON.parse(msg.content.toString());

            onNotification(event, payload);
        }, { noAck: true });
    };

    const assertQueue = async (queue, options = { durable: true }) => {
        const ch = await createChannel();
        await ch.assertQueue(queue, options);
        return ch;
    };

    const publish = async (queue, message, options = {}) => {
        const ch = await assertQueue(queue);
        const buffer = Buffer.from(typeof message === 'string' ? message : JSON.stringify(message));
        // persistent: a mensagem sobrevive a um restart do RabbitMQ (a fila já é durable)
        return ch.sendToQueue(queue, buffer, { persistent: true, ...options });
    };

    // O Job falhou: tenta de novo mais tarde ou, esgotadas as tentativas, guarda em <fila>.failed (visível no painel).
    // A cópia é publicada ANTES do ack da original: se o worker cair no meio, o RabbitMQ entrega a original de novo
    const retryOrPark = async (queue, msg) => {
        const attempt = Number(msg.properties.headers?.[ATTEMPT_HEADER]) || 1;
        const content = msg.content.toString();

        if (attempt >= MAX_JOB_ATTEMPTS) {
            console.error(`Job falhou ${attempt} vezes: guardado na fila ${queue}.failed`);
            return publish(`${queue}.failed`, content);
        }

        console.warn(`Job falhou (tentativa ${attempt}/${MAX_JOB_ATTEMPTS}), de volta à fila ${queue} em ${RETRY_DELAY_SECONDS}s...`);
        await sleep(RETRY_DELAY_SECONDS);

        return publish(queue, content, { headers: { [ATTEMPT_HEADER]: attempt + 1 } });
    };

    const consume = async (queue, onMessage, options = { noAck: false }) => {
        const ch = await assertQueue(queue);
        return ch.consume(queue, async (msg) => {
            if (!msg) {
                return;
            }

            try {
                await onMessage(msg, ch);
            } catch {
                await retryOrPark(queue, msg);
            }

            if (!options.noAck) {
                ch.ack(msg);
            }
        }, options);
    };

    const close = async () => {
        if (channel) {
            await channel.close();
            channel = null;
        }

        if (connection) {
            const current = connection;

            // Antes do close(): é assim que o handleLostConnection sabe que o fechamento foi pedido
            connection = null;
            await current.close();
        }
    };

    return {
        connect,
        isConnected,
        createChannel,
        assertQueue,
        assertExchange,
        notify,
        subscribe,
        publish,
        consume,
        close
    };
})();
