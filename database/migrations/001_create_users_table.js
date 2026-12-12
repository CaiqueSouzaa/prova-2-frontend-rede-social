// Usuários: o id é UUID v4 gerado pelo Postgres (gen_random_uuid()), nunca um número sequencial.
// O nome de usuário só aceita a-z, 0-9, _ e . (até 45) e é único; a senha é o hash do bcrypt.
export async function up(db) {
  await db.query(`
    CREATE TABLE users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(45) NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_.]{1,45}$'),
      profile_name VARCHAR(45) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password TEXT NOT NULL,
      bio TEXT,
      picture TEXT,
      is_private BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE users
  `)
}
