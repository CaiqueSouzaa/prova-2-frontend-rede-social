// Comentários: cada um ligado ao post e ao autor. Excluir o post ou a conta apaga os comentários.
export async function up(db) {
  await db.query(`
    CREATE TABLE comments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)

  await db.query(`
    CREATE INDEX comments_post_id_created_at_index ON comments (post_id, created_at)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE comments
  `)
}
