# Usa imagem oficial do Node 25
FROM node:25

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY package*.json ./
COPY _web.js ./
# O resto do código (app/, routes/, database/...) entra pelo volume .:/app do compose

# Instala dependências + nodemon para "ouvir" as mudanças
RUN npm install -g nodemon && npm install

# nc para o teste de rede do README: daqui o nodeweb alcança o postgres_host (ele é a ponte entre as redes)
RUN apt-get update && apt-get install -y --no-install-recommends netcat-openbsd && rm -rf /var/lib/apt/lists/*

# Não publica porta no host: só o nginx (edge-network) chega na API, em nodeweb_host:3000

# Comando padrão ao iniciar o container
# --exitcrash: se o processo cair, o container termina e o "restart" do compose sobe outro (sem isso, o nodemon fica parado esperando um arquivo mudar)
ENTRYPOINT ["nodemon", "--exitcrash", "_web.js"]
