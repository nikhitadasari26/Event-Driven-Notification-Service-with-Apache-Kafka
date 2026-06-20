const express = require('express');
const { connectProducer } = require('./services/kafka.service');
const apiRoutes = require('./routes/api');
require('dotenv').config();

const app = express();
const port = process.env.API_PORT || 3000;

app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

app.use('/api', apiRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something broke!' });
});

const startServer = async () => {
  if (process.env.NODE_ENV !== 'test') {
    await connectProducer();
    app.listen(port, () => {
      console.log(`API Service listening on port ${port}`);
    });
  }
};

startServer();

module.exports = app;
