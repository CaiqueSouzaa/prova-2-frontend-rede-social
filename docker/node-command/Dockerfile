# Usa imagem oficial do Node 25
FROM node:25

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY package*.json ./
COPY _command.js ./
# O resto do código (app/, database/, utils/...) entra pelo volume .:/app do compose

# Instala dependências
RUN npm install

# Não expõe porta: roda um Command e termina (docker compose run --rm nodecommand-container migrate)

# Comando padrão ao iniciar o container: o nome do Command vem depois, no "run"
ENTRYPOINT ["node", "_command.js"]
