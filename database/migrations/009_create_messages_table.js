// Mensagens do chat de cada grupo: quem mandou (user_id), o texto e quando (created_at = hora do envio).
// Quem grava é o job SaveMessageJob, na fila save-message, e não o websocket.
export async function up(db) {
  await db.query(`
    CREATE TABLE messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)

  await db.query(`
    CREATE INDEX messages_group_id_created_at_index ON messages (group_id, created_at DESC)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE messages
  `)
}
