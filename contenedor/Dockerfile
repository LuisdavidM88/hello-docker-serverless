# Parto de Node.js 24 sobre Alpine, una versión reducida de Linux, para que la imagen pese poco
FROM node:24-alpine

# Todo lo que sigue se hace dentro de la carpeta /app del contenedor
WORKDIR /app

# Copio primero solo los archivos de dependencias. Si después cambio el código pero no
# las dependencias, Docker reutiliza la instalación guardada y construye más rápido
COPY package.json package-lock.json ./

# Instalo las versiones exactas del package-lock.json, sin las herramientas de desarrollo
RUN npm ci --omit=dev

# Ahora sí copio el código, que es lo que cambia más seguido
COPY servidor.js ./

# El servicio no necesita permisos de administrador, así que corre con el usuario «node»
USER node

# Deja indicado que el servicio usa el puerto 8080. No lo abre: eso lo hace «docker run -p»
EXPOSE 8080

# Comando con el que arranca el contenedor
CMD ["node", "servidor.js"]
