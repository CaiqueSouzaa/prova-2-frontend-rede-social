# Usa imagem oficial do Node 25
FROM node:25

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY package*.json ./
COPY resources/ ./resources/
COPY vite.config.js tsconfig.json ./

# Instala dependências (o vite é o do package.json, na mesma versão do compilador)
RUN npm install

# Servidor de desenvolvimento com HMR, publicado no compose (5172)
EXPOSE 5172

# Comando padrão ao iniciar o container
ENTRYPOINT ["npx", "vite"]
