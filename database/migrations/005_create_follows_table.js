// Seguir: N×N usuário ↔ usuário. Em perfil privado o pedido nasce "pending"; aceito, vira "accepted".
// Um único registro por par (quem segue, quem é seguido), e ninguém segue a si mesmo.
export async function up(db) {
  await db.query(`
    CREATE TABLE follows (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      followed_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(10) NOT NULL CHECK (status IN ('pending', 'accepted')),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (follower_id, followed_id),
      CHECK (follower_id <> followed_id)
    )
  `)

  await db.query(`
    CREATE INDEX follows_followed_id_status_index ON follows (followed_id, status)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE follows
  `)
}
