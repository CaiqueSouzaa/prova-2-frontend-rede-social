// Posts: relação 1×N com users (posts.user_id). Texto, imagem ou os dois, nunca os dois vazios.
// A imagem é só o nome do arquivo gravado em storage/posts (um UUID gerado pelo servidor).
export async function up(db) {
  await db.query(`
    CREATE TABLE posts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT,
      image TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      CHECK (text IS NOT NULL OR image IS NOT NULL)
    )
  `)

  await db.query(`
    CREATE INDEX posts_user_id_created_at_index ON posts (user_id, created_at DESC)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE posts
  `)
}
