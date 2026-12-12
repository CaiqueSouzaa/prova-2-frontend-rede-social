import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const FriendshipModel = sequelize.define(
    'FriendshipModel',
    {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        requester_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        addressee_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        // "pending" (pedido enviado) ou "accepted" (amizade)
        status: {
            type: DataTypes.STRING(10),
            allowNull: false
        }
    },
    {
        tableName: 'friendships',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default FriendshipModel
