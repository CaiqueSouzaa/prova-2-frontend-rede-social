/**
 * Arquivo principal de rotas da aplicação.
 * Define todas as rotas da API REST. O Nginx tira o prefixo /api: /api/login chega aqui como /login.
 */

import { Router } from 'express';
import express from 'express';
import fileUpload from 'express-fileupload';
import MetricsController from '../app/Http/Controllers/MetricsController.js';
import Return404Controller from '../app/Http/Controllers/Return404Controller.js';
import LoginController from '../app/Http/Controllers/LoginController.js';
import CreateUserController from '../app/Http/Controllers/UserApi/CreateUserController.js';
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js';
import ParseCookiesMiddleware from '../app/Http/Middlewares/ParseCookiesMiddleware.js';
import AuthMiddleware from '../app/Http/Middlewares/AuthMiddleware.js';
import StorageService from '../app/Services/StorageService.js';
import userRouter from './apis/userRouter.js';
import meRouter from './apis/meRouter.js';
import postRouter from './apis/postRouter.js';
import groupRouter from './apis/groupRouter.js';
import searchRouter from './apis/searchRouter.js';

const router = Router();

/**
 * Métricas: mede a duração de toda requisição (histograma do Prometheus)
 */
router.use(MetricsMiddleware);

/**
 * Endpoint que o Prometheus coleta (o nginx bloqueia o acesso de fora)
 * GET /metrics
 */
router.get('/metrics', MetricsController);

/**
 * Middleware para parsear cookies
 * Deixa o cookie auth_token em request.cookies para o AuthMiddleware
 */
router.use(ParseCookiesMiddleware);

/**
 * Middleware para parsear requisições com Content-Type: application/json
 * Permite receber e processar dados JSON no body das requisições
 */
router.use(express.json());

/**
 * Middleware para parsear requisições com Content-Type: application/x-www-form-urlencoded
 * Permite receber dados enviados por formulários HTML tradicionais
 */
router.use(express.urlencoded({ extended: true }));

/**
 * Middleware para upload de arquivos
 * Adiciona suporte a multipart/form-data para envio de arquivos.
 * Acima de 5 MB o arquivo chega cortado (truncated) e o VerifyImageMiddleware recusa.
 */
router.use(fileUpload({ limits: { fileSize: StorageService.MAX_IMAGE_BYTES } }));

/**
 * ========================================
 * ROTAS DE API REST
 * ========================================
 */

/** Públicas: login e cadastro */
router.post('/login', LoginController);

router.post('/users', CreateUserController);

/** Todas as outras exigem o cookie auth_token (o AuthMiddleware grava request.userId) */
router.use("/users", AuthMiddleware, userRouter);

router.use("/me", AuthMiddleware, meRouter);

router.use("/posts", AuthMiddleware, postRouter);

router.use("/groups", AuthMiddleware, groupRouter);

router.use("/search", AuthMiddleware, searchRouter);

/**
 * Fallback 404 para requisições não encontradas
 * Captura qualquer rota que não foi definida acima
 * e retorna um erro 404 apropriado
 */
router.use(Return404Controller);

export default router;
