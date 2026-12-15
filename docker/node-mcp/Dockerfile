# Usa imagem oficial do Node 25
FROM node:25

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY package*.json ./
COPY _mcp.js ./
# O resto do código (app/Tools, app/Services, database/connections, utils...) entra pelo volume .:/app do compose

# Instala dependências + nodemon para "ouvir" as mudanças
RUN npm install -g nodemon && npm install

# A porta é publicada no docker compose: é por ela que o harness (Claude, Cursor...) chega no MCP

# Os argumentos (--transport, --port) vêm do "command" do compose e entram depois do script
# --exitcrash: se o processo cair, o container termina e o "restart" do compose sobe outro (sem isso, o nodemon fica parado esperando um arquivo mudar)
ENTRYPOINT ["nodemon", "--exitcrash", "_mcp.js"]
