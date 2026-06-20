FROM node:18-alpine
WORKDIR /app
COPY api-service/package*.json ./
RUN npm install
COPY api-service/ .
COPY tests/api-tests/ ./tests/
EXPOSE 3000
CMD ["npm", "start"]
