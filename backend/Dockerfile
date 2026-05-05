FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy the rest of the backend source code
COPY . .

# Expose the port (Cloud Run dynamically provides the $PORT variable)
EXPOSE 8080

# Start the server (Assuming server.js is the entry point based on directory structure)
CMD ["node", "server.js"]
