import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const FollowModel = sequelize.define(
    'FollowModel',
    {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        follower_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        followed_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        // "pending" (perfil privado, esperando o aceite) ou "accepted"
        status: {
            type: DataTypes.STRING(10),
            allowNull: false
        }
    },
    {
        tableName: 'follows',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default FollowModel
