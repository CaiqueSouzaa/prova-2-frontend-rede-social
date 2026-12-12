import UserModel from "../app/Models/UserModel.js";
import PostModel from "../app/Models/PostModel.js";
import CommentModel from "../app/Models/CommentModel.js";
import LikeModel from "../app/Models/LikeModel.js";
import FollowModel from "../app/Models/FollowModel.js";
import FriendshipModel from "../app/Models/FriendshipModel.js";
import GroupModel from "../app/Models/GroupModel.js";
import GroupMemberModel from "../app/Models/GroupMemberModel.js";
import MessageModel from "../app/Models/MessageModel.js";
import NotificationModel from "../app/Models/NotificationModel.js";

/**
 * Relacionamentos entre os Models (hasMany, belongsTo, belongsToMany).
 * Chamado uma vez pelo bootstrap/app.js; cada Model novo registra aqui as suas relações.
 */
export default function initRelations() {
    // 1×N: usuário → posts
    UserModel.hasMany(PostModel, {
        foreignKey: "user_id",
        as: "posts"
    });

    PostModel.belongsTo(UserModel, {
        foreignKey: "user_id",
        as: "author"
    });

    // Comentários: do post e do autor
    PostModel.hasMany(CommentModel, {
        foreignKey: "post_id",
        as: "comments"
    });

    CommentModel.belongsTo(PostModel, {
        foreignKey: "post_id",
        as: "post"
    });

    CommentModel.belongsTo(UserModel, {
        foreignKey: "user_id",
        as: "author"
    });

    // N×N com pivô: usuário ↔ post (curtidas)
    UserModel.belongsToMany(PostModel, {
        through: LikeModel,
        foreignKey: "user_id",
        otherKey: "post_id",
        as: "likedPosts"
    });

    PostModel.belongsToMany(UserModel, {
        through: LikeModel,
        foreignKey: "post_id",
        otherKey: "user_id",
        as: "likers"
    });

    // Seguir: usuário ↔ usuário
    FollowModel.belongsTo(UserModel, {
        foreignKey: "follower_id",
        as: "follower"
    });

    FollowModel.belongsTo(UserModel, {
        foreignKey: "followed_id",
        as: "followed"
    });

    // Amizade: usuário ↔ usuário
    FriendshipModel.belongsTo(UserModel, {
        foreignKey: "requester_id",
        as: "requester"
    });

    FriendshipModel.belongsTo(UserModel, {
        foreignKey: "addressee_id",
        as: "addressee"
    });

    // Grupo: dono e N×N com pivô usuário ↔ grupo (membros)
    GroupModel.belongsTo(UserModel, {
        foreignKey: "owner_id",
        as: "owner"
    });

    UserModel.belongsToMany(GroupModel, {
        through: GroupMemberModel,
        foreignKey: "user_id",
        otherKey: "group_id",
        as: "groups"
    });

    GroupModel.belongsToMany(UserModel, {
        through: GroupMemberModel,
        foreignKey: "group_id",
        otherKey: "user_id",
        as: "members"
    });

    // Mensagens do chat: do grupo e do autor
    MessageModel.belongsTo(GroupModel, {
        foreignKey: "group_id",
        as: "group"
    });

    MessageModel.belongsTo(UserModel, {
        foreignKey: "user_id",
        as: "author"
    });

    // Notificações: quem causou e o post (curtida e comentário)
    NotificationModel.belongsTo(UserModel, {
        foreignKey: "actor_id",
        as: "actor"
    });

    NotificationModel.belongsTo(PostModel, {
        foreignKey: "post_id",
        as: "post"
    });
}
