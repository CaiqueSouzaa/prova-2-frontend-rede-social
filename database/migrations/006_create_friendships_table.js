// Amizade: N×N usuário ↔ usuário, com pedido ("pending") e aceite ("accepted").
// Um único registro por par, em qualquer sentido: o índice único usa LEAST/GREATEST dos dois ids.
export async function up(db) {
  await db.query(`
    CREATE TABLE friendships (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      addressee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(10) NOT NULL CHECK (status IN ('pending', 'accepted')),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      CHECK (requester_id <> addressee_id)
    )
  `)

  await db.query(`
    CREATE UNIQUE INDEX friendships_pair_unique ON friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE friendships
  `)
}
