const request = require('supertest');
const app = require('../src/app');

// Mock Kafka producer
jest.mock('../src/services/kafka.service', () => ({
  connectProducer: jest.fn(),
  publishEvent: jest.fn(),
}));

// Mock Database pool
jest.mock('../src/services/db.service', () => {
  return {
    pool: {
      query: jest.fn()
    }
  };
});

const { publishEvent } = require('../src/services/kafka.service');
const { pool } = require('../src/services/db.service');

describe('API Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/user-activity-events', () => {
    it('should return 202 Accepted and publish event', async () => {
      const payload = {
        event_type: 'user_liked_post',
        payload: {
          user_id: 'user-1',
          post_id: 'post-1',
          recipient_id: 'user-2'
        }
      };

      const res = await request(app)
        .post('/api/user-activity-events')
        .send(payload);

      expect(res.statusCode).toEqual(202);
      expect(res.body).toHaveProperty('message', 'Event published successfully');
      expect(res.body).toHaveProperty('event_id');
      expect(publishEvent).toHaveBeenCalledTimes(1);
    });

    it('should return 400 Bad Request if validation fails', async () => {
      const payload = {
        // missing event_type
        payload: {
          user_id: 'user-1'
        }
      };

      const res = await request(app)
        .post('/api/user-activity-events')
        .send(payload);

      expect(res.statusCode).toEqual(400);
      expect(publishEvent).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/users/:userId/notifications', () => {
    it('should return 200 OK and a list of notifications', async () => {
      const mockRows = [
        {
          notification_id: 'notif-1',
          recipient_user_id: 'user-2',
          event_type: 'user_liked_post',
          message_content: 'User user-1 liked your post post-1.',
          status: 'unread'
        }
      ];
      pool.query.mockResolvedValueOnce([mockRows]);

      const res = await request(app).get('/api/users/user-2/notifications');

      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual(mockRows);
      expect(pool.query).toHaveBeenCalledTimes(1);
    });
  });

  describe('PATCH /api/notifications/:notificationId/read', () => {
    it('should return 204 No Content if updated', async () => {
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

      const res = await request(app).patch('/api/notifications/notif-1/read');

      expect(res.statusCode).toEqual(204);
      expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('should return 404 Not Found if notification does not exist', async () => {
      pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

      const res = await request(app).patch('/api/notifications/notif-unknown/read');

      expect(res.statusCode).toEqual(404);
      expect(res.body).toHaveProperty('error', 'Notification not found');
    });
  });
});
