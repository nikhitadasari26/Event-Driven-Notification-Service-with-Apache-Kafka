const { v4: uuidv4 } = require('uuid');
const { pool } = require('./db.service');

const processNotificationEvent = async (eventData) => {
  const { event_id, event_type, payload } = eventData;
  const recipient_id = payload.recipient_id || payload.liked_by_user_id;

  if (!recipient_id) {
    console.warn(`[${event_id}] Skipping event due to missing recipient_id`, eventData);
    return;
  }

  let message_content = '';
  switch (event_type) {
    case 'user_liked_post':
      message_content = `User ${payload.user_id} liked your post ${payload.post_id}.`;
      break;
    case 'user_commented':
      message_content = `User ${payload.user_id} commented on your post.`;
      break;
    default:
      console.warn(`[${event_id}] Unrecognized event type: ${event_type}`);
      message_content = `You have a new activity notification.`;
      break;
  }

  const notification_id = uuidv4();

  const connection = await pool.getConnection();
  try {
    // We insert into notifications. The processed_event_id is UNIQUE.
    // If we try to insert a duplicate processed_event_id, it will throw ER_DUP_ENTRY.
    // This provides our idempotency.
    await connection.query(
      `INSERT INTO notifications 
       (notification_id, recipient_user_id, event_type, message_content, processed_event_id)
       VALUES (?, ?, ?, ?, ?)`,
      [notification_id, recipient_id, event_type, message_content, event_id]
    );

    console.log(`[${event_id}] Successfully generated notification ${notification_id} for user ${recipient_id}`);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      console.log(`[${event_id}] Idempotency check: Notification already processed for this event. Skipping.`);
    } else {
      console.error(`[${event_id}] Database error during notification insertion:`, error);
      throw error; // Let consumer handle the retry if necessary or just log
    }
  } finally {
    connection.release();
  }
};

module.exports = {
  processNotificationEvent
};
