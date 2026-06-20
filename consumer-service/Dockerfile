FROM node:18-alpine
WORKDIR /app
COPY consumer-service/package*.json ./
RUN npm install
COPY consumer-service/ .
COPY tests/consumer-tests/ ./tests/
EXPOSE 3001
CMD ["npm", "start"]
