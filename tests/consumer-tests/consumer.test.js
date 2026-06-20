// Mock Database pool
jest.mock('../src/services/db.service', () => {
  const mockRelease = jest.fn();
  const mockQuery = jest.fn();
  const mockGetConnection = jest.fn().mockResolvedValue({
    query: mockQuery,
    release: mockRelease
  });

  return {
    pool: {
      getConnection: mockGetConnection
    },
    mockQuery, // export to use in tests
    mockRelease
  };
});

const { processNotificationEvent } = require('../src/services/notification.service');
const dbMock = require('../src/services/db.service');

describe('Notification Service', () => {
  const mockQuery = dbMock.mockQuery;
  const mockRelease = dbMock.mockRelease;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should generate and insert notification for user_liked_post event', async () => {
    mockQuery.mockResolvedValueOnce([{}]); // Simulate successful insert

    const eventData = {
      event_id: 'event-1',
      event_type: 'user_liked_post',
      payload: {
        user_id: 'user-1',
        post_id: 'post-1',
        recipient_id: 'user-2'
      }
    };

    await processNotificationEvent(eventData);

    expect(mockQuery).toHaveBeenCalledTimes(1);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO notifications'),
      expect.arrayContaining(['user-2', 'user_liked_post', 'User user-1 liked your post post-1.', 'event-1'])
    );
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it('should handle idempotency via unique constraint error', async () => {
    const error = new Error('Duplicate entry');
    error.code = 'ER_DUP_ENTRY';
    mockQuery.mockRejectedValueOnce(error);

    const eventData = {
      event_id: 'event-1', // same event id
      event_type: 'user_liked_post',
      payload: {
        user_id: 'user-1',
        post_id: 'post-1',
        recipient_id: 'user-2'
      }
    };

    // Should not throw, should handle internally
    await expect(processNotificationEvent(eventData)).resolves.not.toThrow();

    expect(mockQuery).toHaveBeenCalledTimes(1);
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });
});
