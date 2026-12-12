# Usa imagem oficial do Node 24
FROM node:24

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY package*.json ./
COPY resources/ ./resources/
COPY docker/node24-vite-compiler/vite.config.js ./

# Instala dependências (o vite é o do package.json, na mesma versão do HMR)
RUN npm install

# Não expõe porta: não é um servidor, só compila resources/ -> public/ (o public-volume que o nginx serve)
# e fica "ouvindo" (--watch) por mudanças nos arquivos fonte

# Comando padrão ao iniciar o container
ENTRYPOINT ["npx", "vite", "build", "--watch"]
