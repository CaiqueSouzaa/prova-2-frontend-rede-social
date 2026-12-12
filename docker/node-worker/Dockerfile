# Usa imagem oficial do Node 25
FROM node:25

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY package*.json ./
COPY _worker.js ./
# O resto do código (app/Jobs, database/connections, utils...) entra pelo volume .:/app do compose

# Instala dependências + nodemon para "ouvir" as mudanças
RUN npm install -g nodemon && npm install

# Não expõe porta: o worker não é servidor HTTP, só consome a fila do RabbitMQ

# O argumento --queue vem do "command" do compose: um container por fila
ENTRYPOINT ["nodemon", "_worker.js"]
