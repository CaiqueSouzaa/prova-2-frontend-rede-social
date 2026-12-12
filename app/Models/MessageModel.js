import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const MessageModel = sequelize.define(
    'MessageModel',
    {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        group_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        user_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        text: {
            type: DataTypes.TEXT,
            allowNull: false
        }
    },
    {
        tableName: 'messages',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default MessageModel
