# El mismo servicio en un contenedor y en una función

Diseño y Arquitectura de Software (ISWZ2202) · Semana 13 · David Morales

El servicio tiene un solo endpoint, `GET /hello?name=Ana`, que responde un saludo en JSON. Primero lo empaqueté en un contenedor de Docker y después lo hice como función de Azure, las dos veces con Node.js 24.

**Imagen publicada en Docker Hub** · [owsla2014/hello:1.0](https://hub.docker.com/r/owsla2014/hello)

| Carpeta | Contenido |
|---|---|
| [`contenedor`](contenedor) | El servicio con Express y su [`Dockerfile`](contenedor/Dockerfile) comentado |
| [`funcion`](funcion) | La función con disparador HTTP, en el modelo v4 de Node.js |
| [`capturas`](capturas) | Evidencias de la ejecución |

## 1. Microservicio en un contenedor

Se necesitan Node.js y Docker Desktop. Primero se prueba el servicio sin Docker.

```
cd contenedor
npm ci
npm start
curl "http://localhost:8080/hello?name=Ana"
```

![Respuesta del servicio sin Docker](capturas/01-servicio-sin-docker.png)

*Figura 1. El servicio responde en el computador antes de empaquetarlo*

Después se detiene el servicio con Ctrl + C, se construye la imagen y se ejecuta.

```
docker build -t owsla2014/hello:1.0 .
docker run -p 8080:8080 owsla2014/hello:1.0
curl "http://localhost:8080/hello?name=Ana"
```

![Salida de docker build](capturas/02-docker-build.png)

*Figura 2. Segunda construcción, donde Docker reutiliza las capas que no cambiaron*

![Contenedor en ejecución](capturas/03-contenedor-en-ejecucion.png)

*Figura 3. El contenedor recibe la petición por el puerto 8080*

Al final se publica en Docker Hub.

```
docker login
docker push owsla2014/hello:1.0
```

![Salida de docker push](capturas/04-docker-push.png)

*Figura 4. La etiqueta 1.0 queda publicada con su digest*

Con la imagen publicada, cualquier persona puede ejecutar el servicio sin descargar el código, solo con `docker run -p 8080:8080 owsla2014/hello:1.0`.

## 2. La misma funcionalidad como función

**Ruta elegida.** En local con Azure Functions Core Tools. **La función no se desplegó en la nube.** Quise usar Azure for Students, pero mi suscripción aparece deshabilitada y con el crédito en 0, así que no permite crear recursos.

```
npm install -g azure-functions-core-tools@4
cd funcion
npm ci
func start
curl "http://localhost:7071/api/hello?name=Ana"
```

![Función en ejecución](capturas/05-funcion-en-ejecucion.png)

*Figura 5. Core Tools publica la ruta `/api/hello` y la función responde*

En la función no hay servidor ni puerto en el código. Solo se declara la ruta y lo que devuelve, y Core Tools se encarga del resto.

## 3. Comparación

### Lo que medí

| | Contenedor | Función en local |
|---|---|---|
| Preparar la herramienta | Docker Desktop ya estaba instalado | 145,3 s para instalar Core Tools |
| Construir | 20,8 s la primera vez y 1,5 s la segunda | No se construye nada |
| Arrancar hasta la primera respuesta | 1,3 s | 4,2 s |
| Mediana de 20 llamadas | 3,9 ms | 7,3 ms |
| Publicar | 58,8 s en Docker Hub | No se publicó |
| Memoria en uso | 22 MiB | No la medí |

### ¿Qué fue más rápido de implementar y desplegar?

El contenedor fue más rápido. Docker ya estaba instalado, y entre construir, ejecutar y publicar pasó cerca de un minuto y medio, con la imagen disponible para cualquiera. Para la función primero tuve que instalar Core Tools, que por sí solo tardó 145 segundos, y no llegué a desplegarla porque dependía de una cuenta en la nube que no pude usar. Si la herramienta ya estuviera instalada, la función quedaría lista en local en unos 7 segundos, sin construir ninguna imagen.

### ¿Qué complejidad encontré en cada tecnología?

En el contenedor lo más complejo fue entender el Dockerfile, sobre todo el orden de las instrucciones. Docker reutiliza las capas que no cambiaron, y por eso la segunda construcción bajó de 20,8 a 1,5 segundos. Copiar primero las dependencias sirve para no instalarlas de nuevo cuando solo cambia el código. También tuve un conflicto con el puerto 8080, que ya lo usaba el gateway de mi proyecto final, y tuve que detener ese contenedor para hacer la prueba.

En la función el código es más corto, porque no levanta un servidor. La dificultad estuvo alrededor. Me costó entender que la ruta lleva el prefijo `/api`, que no aparece en el código, y no pude usar la suscripción de Azure. Además, el contenedor corre igual en cualquier equipo con Docker, mientras que la función depende de las herramientas de su proveedor.

### Limitaciones de la función

| Límite | Valor en el plan de consumo de Azure |
|---|---|
| Tiempo máximo | 5 minutos por defecto y 10 como máximo. Una petición HTTP debe responder antes de 230 segundos |
| Memoria | 1,5 GB por instancia |
| Instancias | Hasta 200 en Windows y 100 en Linux |
| Crecimiento con HTTP | Como máximo una instancia nueva por segundo |

Fuente: Microsoft (s.f.-a, s.f.-b)

Microsoft recomienda el plan Flex Consumption para las funciones nuevas (s.f.-a). Uso los valores del plan de consumo porque es el que indica la guía de la tarea.

**Estado.** La función no recuerda nada entre una llamada y otra, por lo que cualquier dato debe ir a una base de datos o a una caché.

**Arranque en frío.** En mi prueba la primera ejecución tardó 160 ms y las siguientes entre 2 y 8 ms. En la nube la diferencia es mayor, porque primero hay que asignar una máquina.

### Costo con 100 millones de solicitudes al mes

Son unas 39 solicitudes por segundo en promedio. Usé los precios de Azure en la región East US (Microsoft, 2026) y resté la parte gratuita de cada mes.

| Opción | Cálculo | Total al mes |
|---|---|---|
| Función como `/hello`, con el cobro mínimo de 128 MB y 100 ms | 99 millones × 0,20 USD por millón = 19,80, más 850 000 GB-s × 0,000016 = 13,60 | **33,40 USD** |
| Función más pesada, de 512 MB y 500 ms | 19,80 más 24,6 millones de GB-s × 0,000016 = 393,60 | **413,40 USD** |
| Contenedor en Azure Container Apps, con 2 réplicas de 0,25 vCPU y 0,5 GiB encendidas todo el mes | CPU 26,78, más memoria 6,70, más 98 millones de solicitudes × 0,40 USD por millón = 39,20 | **72,68 USD** |

Para un servicio tan pequeño conviene la función. Sin embargo, su costo sube con la duración y la memoria de cada llamada, mientras que el del contenedor depende de cuántas réplicas están encendidas.

### ¿Qué arquitectura recomiendo para una tienda con picos de tráfico?

La tienda atiende 50 solicitudes por segundo y sube a 5 000 durante dos horas, que son 36 millones de solicitudes solo en el pico. **Recomiendo contenedores con escalado automático para lo que el cliente espera en pantalla, y funciones activadas por una cola para lo que puede hacerse después.**

| Criterio | Contenedores para catálogo, carrito y pago | Funciones para correos, facturas y avisos |
|---|---|---|
| **Escalado** | Se pueden encender réplicas antes de la promoción, porque se sabe a qué hora empieza | Crecen solas según la cola. Con HTTP solo suman una instancia por segundo, así que un salto de 50 a 5 000 tomaría cerca de un minuto si cada instancia atendiera 100 solicitudes por segundo |
| **Arranque en frío** | Las réplicas ya están encendidas cuando llega el cliente | Existe, pero nadie está esperando la respuesta en pantalla |
| **Costo** | Las 50 solicitudes por segundo son constantes, por lo que las réplicas base se aprovechan todo el mes | No cuestan mientras no hay mensajes |
| **Límites de ejecución** | No tienen un tiempo máximo impuesto | Tareas cortas, lejos de los 10 minutos |
| **Operación** | Hay que mantener imágenes, réplicas y monitoreo | El proveedor administra los servidores |

La cola también protege a la tienda. Si llegan más pedidos de los que se pueden procesar, los mensajes esperan en lugar de perderse. El riesgo de esta combinación es que hay más piezas que operar, y se controla con monitoreo y con una cola para los mensajes que fallan.

Es la misma combinación que uso en mi proyecto final, donde los microservicios corren en contenedores detrás de un API Gateway y dos funciones se activan con colas de RabbitMQ para detectar movimientos inusuales y enviar los avisos.

## 4. Declaración de uso de IA

Usé Claude (Anthropic) como apoyo para escribir el código, el Dockerfile y los comandos de prueba, para calcular los costos y para redactar un borrador de este documento. Los comandos se ejecutaron en mi computador, y los tiempos y las capturas son de esa ejecución.

Por criterio propio probé primero la ruta de Azure. Como la suscripción estaba deshabilitada, decidí no pasarla a pago por uso y terminar con la ruta local, que la guía permite.

## Referencias

Microsoft. (s.f.-a). *Azure Functions hosting options*. Microsoft Learn. https://learn.microsoft.com/azure/azure-functions/functions-scale

Microsoft. (s.f.-b). *Event-driven scaling in Azure Functions*. Microsoft Learn. https://learn.microsoft.com/azure/azure-functions/event-driven-scaling

Microsoft. (2026). *Azure Retail Prices API* [Conjunto de datos]. Recuperado el 23 de diciembre de 2026, de https://prices.azure.com/api/retail/prices
