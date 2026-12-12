// Curtidas: tabela pivô N×N usuário ↔ post. O par (user_id, post_id) é a chave: ninguém curte duas vezes.
export async function up(db) {
  await db.query(`
    CREATE TABLE likes (
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, post_id)
    )
  `)

  await db.query(`
    CREATE INDEX likes_post_id_index ON likes (post_id)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE likes
  `)
}
