import { Router } from 'express';

import GetPostImageController from '../../app/Http/Controllers/PostApi/GetPostImageController.js';
import ListCommentController from '../../app/Http/Controllers/CommentApi/ListCommentController.js';
import CreateCommentController from '../../app/Http/Controllers/CommentApi/CreateCommentController.js';
import VerifyUuidMiddleware from '../../app/Http/Middlewares/VerifyUuidMiddleware.js';

/**
 * Posts de qualquer pessoa, se quem está no token pode vê-los (o CRUD dos meus fica no meRouter)
 */
export default (() => {
    const router = Router();

    router.param('id', VerifyUuidMiddleware);

    router.get('/:id/image', GetPostImageController);

    router.get('/:id/comments', ListCommentController);

    router.post('/:id/comments', CreateCommentController);

    return router;
})();
