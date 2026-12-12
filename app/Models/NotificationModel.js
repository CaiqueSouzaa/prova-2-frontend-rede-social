import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const NotificationModel = sequelize.define(
    'NotificationModel',
    {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        // Quem recebe
        user_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        // Quem causou
        actor_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        // new_follower, follow_request, follow_accepted, friend_request, friend_accepted, post_like ou post_comment
        type: {
            type: DataTypes.STRING(20),
            allowNull: false
        },

        // Só em curtida e comentário
        post_id: {
            type: DataTypes.UUID,
            allowNull: true
        },

        // Nulo enquanto não for lida
        read_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    },
    {
        tableName: 'notifications',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default NotificationModel
