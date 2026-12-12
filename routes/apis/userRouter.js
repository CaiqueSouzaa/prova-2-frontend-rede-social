import { Router } from 'express';

import GetProfileController from '../../app/Http/Controllers/UserApi/GetProfileController.js';
import GetProfilePictureController from '../../app/Http/Controllers/UserApi/GetProfilePictureController.js';
import ListUserPostsController from '../../app/Http/Controllers/UserApi/ListUserPostsController.js';

/**
 * Perfis de outras pessoas, pelo nome de usuário (o cadastro, POST /users, é público e fica no router.js)
 */
export default (() => {
    const router = Router();

    router.get('/:username', GetProfileController);

    router.get('/:username/picture', GetProfilePictureController);

    router.get('/:username/posts', ListUserPostsController);

    return router;
})();
