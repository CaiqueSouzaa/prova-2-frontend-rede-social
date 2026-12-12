import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const GroupModel = sequelize.define(
    'GroupModel',
    {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        owner_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        name: {
            type: DataTypes.STRING(80),
            allowNull: false
        },

        description: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    },
    {
        tableName: 'groups',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default GroupModel
