// Notificações: user_id é quem recebe, actor_id quem causou; post_id só em curtida e comentário.
// read_at fica nulo enquanto a notificação não for lida. Quem grava é o job SendNotificationJob, na fila notification.
export async function up(db) {
  await db.query(`
    CREATE TABLE notifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      actor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(20) NOT NULL CHECK (type IN ('new_follower', 'follow_request', 'follow_accepted', 'friend_request', 'friend_accepted', 'post_like', 'post_comment')),
      post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
      read_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)

  await db.query(`
    CREATE INDEX notifications_user_id_created_at_index ON notifications (user_id, created_at DESC)
  `)
}

export async function down(db) {
  await db.query(`
    DROP TABLE notifications
  `)
}
