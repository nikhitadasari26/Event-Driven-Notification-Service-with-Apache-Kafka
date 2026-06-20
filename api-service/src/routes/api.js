const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notification.controller');

router.post('/user-activity-events', notificationController.publishUserActivityEvent);
router.get('/users/:userId/notifications', notificationController.getUserNotifications);
router.patch('/notifications/:notificationId/read', notificationController.markNotificationAsRead);

module.exports = router;
