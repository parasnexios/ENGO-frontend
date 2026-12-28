FROM node:20.15.1-alpine

WORKDIR /usr/src/app

COPY . .

RUN apk add --no-cache bash git

RUN npm install 

ENV NODE_OPTIONS="--max-old-space-size=3072"

RUN npx tsc -p tsconfig.json

CMD ["npm", "start"]
