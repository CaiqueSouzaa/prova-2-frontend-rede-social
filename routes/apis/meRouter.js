import { Router } from 'express';

import GetMeController from '../../app/Http/Controllers/MeApi/GetMeController.js';
import UpdateMeController from '../../app/Http/Controllers/MeApi/UpdateMeController.js';
import DeleteMeController from '../../app/Http/Controllers/MeApi/DeleteMeController.js';
import UploadPictureController from '../../app/Http/Controllers/MeApi/UploadPictureController.js';
import GetPictureController from '../../app/Http/Controllers/MeApi/GetPictureController.js';
import ListMyPostsController from '../../app/Http/Controllers/PostApi/ListMyPostsController.js';
import CreatePostController from '../../app/Http/Controllers/PostApi/CreatePostController.js';
import UpdatePostController from '../../app/Http/Controllers/PostApi/UpdatePostController.js';
import DeletePostController from '../../app/Http/Controllers/PostApi/DeletePostController.js';
import ListMyLikesController from '../../app/Http/Controllers/LikeApi/ListMyLikesController.js';
import CreateLikeController from '../../app/Http/Controllers/LikeApi/CreateLikeController.js';
import DeleteLikeController from '../../app/Http/Controllers/LikeApi/DeleteLikeController.js';
import UpdateCommentController from '../../app/Http/Controllers/CommentApi/UpdateCommentController.js';
import DeleteCommentController from '../../app/Http/Controllers/CommentApi/DeleteCommentController.js';
import CreateFollowController from '../../app/Http/Controllers/FollowApi/CreateFollowController.js';
import DeleteFollowController from '../../app/Http/Controllers/FollowApi/DeleteFollowController.js';
import ListFollowRequestController from '../../app/Http/Controllers/FollowApi/ListFollowRequestController.js';
import AcceptFollowRequestController from '../../app/Http/Controllers/FollowApi/AcceptFollowRequestController.js';
import RejectFollowRequestController from '../../app/Http/Controllers/FollowApi/RejectFollowRequestController.js';
import CreateFriendRequestController from '../../app/Http/Controllers/FriendshipApi/CreateFriendRequestController.js';
import ListFriendRequestController from '../../app/Http/Controllers/FriendshipApi/ListFriendRequestController.js';
import AcceptFriendRequestController from '../../app/Http/Controllers/FriendshipApi/AcceptFriendRequestController.js';
import RejectFriendRequestController from '../../app/Http/Controllers/FriendshipApi/RejectFriendRequestController.js';
import DeleteFriendshipController from '../../app/Http/Controllers/FriendshipApi/DeleteFriendshipController.js';
import ListNotificationController from '../../app/Http/Controllers/NotificationApi/ListNotificationController.js';
import CountUnreadNotificationController from '../../app/Http/Controllers/NotificationApi/CountUnreadNotificationController.js';
import ReadNotificationController from '../../app/Http/Controllers/NotificationApi/ReadNotificationController.js';
import ListMyGroupController from '../../app/Http/Controllers/MyGroupApi/ListMyGroupController.js';
import JoinGroupController from '../../app/Http/Controllers/MyGroupApi/JoinGroupController.js';
import LeaveGroupController from '../../app/Http/Controllers/MyGroupApi/LeaveGroupController.js';
import VerifyImageMiddleware from '../../app/Http/Middlewares/VerifyImageMiddleware.js';
import VerifyUuidMiddleware from '../../app/Http/Middlewares/VerifyUuidMiddleware.js';

/**
 * API Contextual: tudo o que pertence a quem está no token. O dono nunca vem no corpo nem na URL.
 */
export default (() => {
    const router = Router();

    /** Todo :id e :postId daqui é UUID; fora do formato, 400 antes de chegar ao banco */
    router.param('id', VerifyUuidMiddleware);
    router.param('postId', VerifyUuidMiddleware);

    // Perfil
    router.get('/', GetMeController);

    router.put('/', UpdateMeController);

    router.delete('/', DeleteMeController);

    router.post('/picture', VerifyImageMiddleware, UploadPictureController);

    router.get('/picture', GetPictureController);

    // Posts (CRUD 1×N)
    router.get('/posts', ListMyPostsController);

    router.post('/posts', VerifyImageMiddleware, CreatePostController);

    router.put('/posts/:id', VerifyImageMiddleware, UpdatePostController);

    router.delete('/posts/:id', DeletePostController);

    // Curtidas (N×N usuário ↔ post)
    router.get('/likes', ListMyLikesController);

    router.post('/likes', CreateLikeController);

    router.delete('/likes/:postId', DeleteLikeController);

    // Comentários meus
    router.put('/comments/:id', UpdateCommentController);

    router.delete('/comments/:id', DeleteCommentController);

    // Seguir
    router.post('/following', CreateFollowController);

    router.delete('/following/:id', DeleteFollowController);

    router.get('/follow-requests', ListFollowRequestController);

    router.post('/follow-requests/:id/accept', AcceptFollowRequestController);

    router.post('/follow-requests/:id/reject', RejectFollowRequestController);

    // Amizade
    router.post('/friend-requests', CreateFriendRequestController);

    router.get('/friend-requests', ListFriendRequestController);

    router.post('/friend-requests/:id/accept', AcceptFriendRequestController);

    router.post('/friend-requests/:id/reject', RejectFriendRequestController);

    router.delete('/friendships/:id', DeleteFriendshipController);

    // Notificações
    router.get('/notifications', ListNotificationController);

    router.get('/notifications/unread-count', CountUnreadNotificationController);

    router.put('/notifications/:id/read', ReadNotificationController);

    // Meus grupos (N×N usuário ↔ grupo)
    router.get('/groups', ListMyGroupController);

    router.post('/groups', JoinGroupController);

    router.delete('/groups/:id', LeaveGroupController);

    return router;
})();
