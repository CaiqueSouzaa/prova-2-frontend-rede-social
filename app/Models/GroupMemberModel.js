import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

// Model da pivô N×N usuário ↔ grupo: a chave é o par (user_id, group_id)
const GroupMemberModel = sequelize.define(
    'GroupMemberModel',
    {
        user_id: {
            type: DataTypes.UUID,
            primaryKey: true
        },

        group_id: {
            type: DataTypes.UUID,
            primaryKey: true
        }
    },
    {
        tableName: 'group_members',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
)

export default GroupMemberModel
