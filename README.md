# Event-Driven Notification Service

A robust backend service implementing an event-driven notification system using Apache Kafka, Node.js, Express, and MySQL.

## Architecture

This project is built using Event-Driven Architecture (EDA), providing a scalable, resilient, and decoupled system. It consists of two main services:
- **API Service**: Exposes REST endpoints to publish user activity events (like liking a post) to a Kafka topic, and fetch notifications.
- **Consumer Service**: Listens to the Kafka topic, processes events independently, and generates notifications stored in MySQL.

## Prerequisites
- Docker and Docker Compose installed.

## Setup Instructions

1. **Environment Configuration**
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. **Start Services**
   Use Docker Compose to build and start all components (API, Consumer, Kafka, ZooKeeper, MySQL):
   ```bash
   docker compose up -d --build
   ```

3. **Verify Health**
   Ensure all services report as `healthy`:
   ```bash
   docker compose ps
   ```

## API Documentation

### 1. Publish User Activity Event
Receives a user activity event and publishes it to Kafka.
- **Endpoint**: `POST /api/user-activity-events`
- **Body**:
  ```json
  {
    "event_type": "user_liked_post",
    "payload": {
      "user_id": "test-user-1",
      "post_id": "post-123",
      "recipient_id": "test-user-2"
    }
  }
  ```
- **Example cURL**:
  ```bash
  curl -X POST http://localhost:3000/api/user-activity-events \
  -H "Content-Type: application/json" \
  -d '{"event_type": "user_liked_post", "payload": {"user_id": "test-user-1", "post_id": "post-123", "recipient_id": "test-user-2"}}'
  ```
- **Response**: `202 Accepted`

### 2. Get User Notifications
Retrieves all unread notifications for a user.
- **Endpoint**: `GET /api/users/{userId}/notifications`
- **Example cURL**:
  ```bash
  curl -X GET http://localhost:3000/api/users/test-user-2/notifications
  ```
- **Response**: `200 OK`

### 3. Mark Notification as Read
Marks a specific notification as read.
- **Endpoint**: `PATCH /api/notifications/{notificationId}/read`
- **Example cURL**:
  ```bash
  # Replace <notification_id> with the ID obtained from the GET request
  curl -X PATCH http://localhost:3000/api/notifications/<notification_id>/read
  ```
- **Response**: `204 No Content`

## Kafka Topics and Message Schema

- **Topic Name**: `user-activity`
- **Message Schema**:
  ```json
  {
    "event_id": "uuid-unique-for-this-event-instance",
    "timestamp": "ISO 8601 string",
    "source": "api-service",
    "event_type": "user_liked_post",
    "payload": {
      "user_id": "uuid-of-actor",
      "post_id": "uuid-of-post",
      "recipient_id": "uuid-of-user-to-notify"
    }
  }
  ```

## Database Schema

```sql
CREATE TABLE IF NOT EXISTS notifications (
    notification_id VARCHAR(36) PRIMARY KEY,
    recipient_user_id VARCHAR(36) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    message_content TEXT NOT NULL,
    status ENUM('unread', 'read') DEFAULT 'unread',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_event_id VARCHAR(36) UNIQUE NOT NULL
);
CREATE INDEX idx_recipient_user_id_status ON notifications (recipient_user_id, status);
```

## Running Tests

To run the unit tests for the API and Consumer services, execute them inside their respective Docker containers:

```bash
docker compose exec api-service npm test
docker compose exec consumer-service npm test
```
