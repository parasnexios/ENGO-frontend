FROM node:20.15.1-alpine

WORKDIR /usr/src/app

COPY . .

RUN apk add --no-cache bash

RUN npm install 

RUN npm run build

CMD ["npm", "start"]
