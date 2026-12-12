// Grupos: a terceira entidade com CRUD. owner_id é quem criou; só o dono edita ou exclui.
export async function up(db) {
  await db.query(`
    CREATE TABLE groups (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(80) NOT NULL,
      description TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE groups
  `)
}
