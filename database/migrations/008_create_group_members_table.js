// Membros do grupo: tabela pivô N×N usuário ↔ grupo. É ela que libera a entrada na sala do chat.
export async function up(db) {
  await db.query(`
    CREATE TABLE group_members (
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, group_id)
    )
  `)

  await db.query(`
    CREATE INDEX group_members_group_id_index ON group_members (group_id)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE group_members
  `)
}
