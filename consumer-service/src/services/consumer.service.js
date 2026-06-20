const { Kafka } = require('kafkajs');
const { processNotificationEvent } = require('./notification.service');
require('dotenv').config();

const kafka = new Kafka({
  clientId: 'consumer-service',
  brokers: (process.env.KAFKA_BROKER_LIST || 'localhost:9092').split(','),
});

const consumer = kafka.consumer({ groupId: process.env.KAFKA_GROUP_ID || 'notification-consumer-group' });

const startConsumer = async () => {
  try {
    await consumer.connect();
    console.log('Kafka Consumer connected successfully.');

    const topic = process.env.KAFKA_TOPIC || 'user-activity';
    await consumer.subscribe({ topic, fromBeginning: true });

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const eventData = JSON.parse(message.value.toString());
          console.log(`Received message on partition ${partition}:`, eventData);
          
          await processNotificationEvent(eventData);
        } catch (error) {
          console.error('Error processing message:', error);
          // In a production system, here we might publish to a Dead Letter Queue (DLQ)
        }
      },
    });
  } catch (error) {
    console.error('Error starting Kafka consumer:', error);
    process.exit(1);
  }
};

module.exports = {
  startConsumer,
  consumer // Exported for testing
};
