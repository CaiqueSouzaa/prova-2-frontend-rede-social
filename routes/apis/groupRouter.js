import { Router } from 'express';

import ListGroupController from '../../app/Http/Controllers/GroupApi/ListGroupController.js';
import GetGroupController from '../../app/Http/Controllers/GroupApi/GetGroupController.js';
import CreateGroupController from '../../app/Http/Controllers/GroupApi/CreateGroupController.js';
import UpdateGroupController from '../../app/Http/Controllers/GroupApi/UpdateGroupController.js';
import DeleteGroupController from '../../app/Http/Controllers/GroupApi/DeleteGroupController.js';
import ListGroupMessageController from '../../app/Http/Controllers/GroupApi/ListGroupMessageController.js';
import VerifyUuidMiddleware from '../../app/Http/Middlewares/VerifyUuidMiddleware.js';

/**
 * CRUD de grupos (editar e excluir só o dono) e o histórico do chat
 */
export default (() => {
    const router = Router();

    router.param('id', VerifyUuidMiddleware);

    router.get('/', ListGroupController);

    router.get('/:id', GetGroupController);

    router.post('/', CreateGroupController);

    router.put('/:id', UpdateGroupController);

    router.delete('/:id', DeleteGroupController);

    router.get('/:id/messages', ListGroupMessageController);

    return router;
})();
