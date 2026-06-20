const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');
const { publishEvent } = require('../services/kafka.service');
const { pool } = require('../services/db.service');

const eventSchema = Joi.object({
  event_type: Joi.string().required(),
  payload: Joi.object({
    user_id: Joi.string().required(),
    post_id: Joi.string().optional(),
    comment_id: Joi.string().optional(),
    recipient_id: Joi.string().required(), // Using recipient_id to match instructions
  }).unknown(true).required()
});

const publishUserActivityEvent = async (req, res) => {
  try {
    const { error, value } = eventSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    // In the prompt example, it was liked_by_user_id in payload, but the kafka schema has recipient_id.
    // We will standardize to recipient_id based on the kafka schema.
    if(value.payload.liked_by_user_id && !value.payload.recipient_id) {
        value.payload.recipient_id = value.payload.liked_by_user_id;
    }

    const event_id = uuidv4();
    const timestamp = new Date().toISOString();

    const kafkaMessage = {
      event_id,
      timestamp,
      source: 'api-service',
      event_type: value.event_type,
      payload: value.payload
    };

    const topic = process.env.KAFKA_TOPIC || 'user-activity';
    await publishEvent(topic, kafkaMessage);

    return res.status(202).json({
      message: 'Event published successfully',
      event_id
    });
  } catch (error) {
    console.error('Error in publishUserActivityEvent:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getUserNotifications = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE recipient_user_id = ? AND status = "unread" ORDER BY created_at DESC',
      [userId]
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.error('Error in getUserNotifications:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

const markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const [result] = await pool.query(
      'UPDATE notifications SET status = "read" WHERE notification_id = ?',
      [notificationId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    return res.status(204).send();
  } catch (error) {
    console.error('Error in markNotificationAsRead:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = {
  publishUserActivityEvent,
  getUserNotifications,
  markNotificationAsRead
};
