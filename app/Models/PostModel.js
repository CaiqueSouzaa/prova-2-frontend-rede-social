import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const PostModel = sequelize.define(
    'PostModel',
    {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        user_id: {
            type: DataTypes.UUID,
            allowNull: false
        },

        text: {
            type: DataTypes.TEXT,
            allowNull: true
        },

        image: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    },
    {
        tableName: 'posts',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default PostModel
