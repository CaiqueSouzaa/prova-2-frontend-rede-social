import { Router } from 'express';

import ListUserController from '../../app/Http/Controllers/UserApi/ListUserController.js';
import GetProfileController from '../../app/Http/Controllers/UserApi/GetProfileController.js';
import GetProfilePictureController from '../../app/Http/Controllers/UserApi/GetProfilePictureController.js';
import ListUserPostsController from '../../app/Http/Controllers/UserApi/ListUserPostsController.js';

/**
 * A lista de pessoas e o perfil de cada uma, pelo nome de usuário (o cadastro, POST /users, é público e fica no router.js)
 */
export default (() => {
    const router = Router();

    router.get('/', ListUserController);

    router.get('/:username', GetProfileController);

    router.get('/:username/picture', GetProfilePictureController);

    router.get('/:username/posts', ListUserPostsController);

    return router;
})();
