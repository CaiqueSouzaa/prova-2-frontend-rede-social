import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

// Model da pivô N×N usuário ↔ post: a chave é o par (user_id, post_id)
const LikeModel = sequelize.define(
    'LikeModel',
    {
        user_id: {
            type: DataTypes.UUID,
            primaryKey: true
        },

        post_id: {
            type: DataTypes.UUID,
            primaryKey: true
        }
    },
    {
        tableName: 'likes',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default LikeModel
