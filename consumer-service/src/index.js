const express = require('express');
const { startConsumer } = require('./services/consumer.service');
const { pool } = require('./services/db.service');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001; // Port 3001 for consumer health check

app.get('/health', async (req, res) => {
  try {
    // Check DB connection
    await pool.query('SELECT 1');
    res.status(200).send('OK');
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).send('ERROR');
  }
});

const startServer = async () => {
  if (process.env.NODE_ENV !== 'test') {
    app.listen(port, () => {
      console.log(`Consumer Service health check listening on port ${port}`);
    });
    
    // Start the Kafka consumer
    await startConsumer();
  }
};

startServer();

module.exports = app;
