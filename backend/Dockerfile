FROM node:20-slim
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package*.json ./
RUN npm install
COPY --chown=node:node . .
RUN NODE_ENV=production npm run build
EXPOSE 1337
CMD ["npm", "start"]
