import { Router } from 'express';

import SearchUserController from '../../app/Http/Controllers/SearchApi/SearchUserController.js';

/**
 * Busca no Elasticsearch
 */
export default (() => {
    const router = Router();

    router.get('/users', SearchUserController);

    return router;
})();
