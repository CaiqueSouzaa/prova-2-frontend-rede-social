import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const UserModel = sequelize.define(
    'UserModel',
    {
        // UUID v4 gerado pelo Postgres (gen_random_uuid()): nenhum id é sequencial
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: sequelize.literal('gen_random_uuid()')
        },

        username: {
            type: DataTypes.STRING(45),
            allowNull: false,
            unique: true
        },

        profile_name: {
            type: DataTypes.STRING(45),
            allowNull: false
        },

        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        },

        password: {
            type: DataTypes.TEXT,
            allowNull: false
        },

        bio: {
            type: DataTypes.TEXT,
            allowNull: true
        },

        picture: {
            type: DataTypes.TEXT,
            allowNull: true
        },

        is_private: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        }
    },
    {
        tableName: 'users',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        // A senha nunca sai: as consultas comuns já vêm sem ela; o login pede com scope('withPassword')
        defaultScope: {
            attributes: { exclude: ['password'] }
        },
        scopes: {
            withPassword: {
                attributes: { include: ['password'] }
            }
        }
    }
)

// O que qualquer pessoa pode ver de um usuário: nunca a senha nem o e-mail (o e-mail só aparece em GET /me)
export const USER_PUBLIC_ATTRIBUTES = ['id', 'username', 'profile_name', 'bio', 'picture', 'is_private']

export default UserModel
