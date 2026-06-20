const { Kafka } = require('kafkajs');
require('dotenv').config();

const kafka = new Kafka({
  clientId: 'api-service',
  brokers: (process.env.KAFKA_BROKER_LIST || 'localhost:9092').split(','),
});

const producer = kafka.producer();

const connectProducer = async () => {
  try {
    await producer.connect();
    console.log('Kafka Producer connected successfully.');
  } catch (error) {
    console.error('Error connecting Kafka Producer:', error);
    process.exit(1);
  }
};

const publishEvent = async (topic, message) => {
  try {
    await producer.send({
      topic,
      messages: [{ value: JSON.stringify(message) }],
    });
  } catch (error) {
    console.error('Error publishing event to Kafka:', error);
    throw error;
  }
};

module.exports = {
  connectProducer,
  publishEvent,
  producer, // exported for testing
};
