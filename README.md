# Calculadora — frontend

Interfaz de calculadora en React y TypeScript. Permite sumar, restar, multiplicar y dividir mediante los botones de pantalla o el teclado. El cálculo se realiza en la [API de Go del repositorio backend](https://github.com/JohhanPC/calculator-backend).

## Arranque con Docker Compose

Necesitas Git y Docker con Docker Compose. Desde la carpeta que quieras usar para el proyecto, clona los dos repositorios como carpetas hermanas:

```sh
git clone https://github.com/JohhanPC/calculator-backend.git
git clone https://github.com/JohhanPC/calculator-frontend.git
```

```text
carpeta-de-trabajo/
├── calculator-backend/
└── calculator-frontend/
```

Entra en `calculator-backend`, donde está `compose.yaml`, y levanta los dos servicios:

```sh
cd calculator-backend
docker compose up --build --wait
```

- [Calculadora](http://127.0.0.1:3000/)
- [Swagger UI](http://127.0.0.1:3000/docs/)

Para detenerlos, ejecuta `docker compose down` desde `calculator-backend`. El [README del backend](https://github.com/JohhanPC/calculator-backend/blob/main/README.md) explica la configuración de Compose y de la API.

## Desarrollo local

Usa Node.js 24 con npm. Arranca la API en el puerto 8080 siguiendo el README del backend. Desde `calculator-frontend`, ejecuta:

```sh
npm ci
npm run dev
```

Abre la URL que imprime Vite, normalmente [http://localhost:5173/](http://localhost:5173/). Vite redirige las peticiones de la API a `http://127.0.0.1:8080`. Puedes cambiar ese destino con la variable de entorno `CALCULATOR_API_PROXY`.

## Uso de la API y decisiones de diseño

La interfaz envía `POST /api/v1/operations/add` con `{"operands":[12,3,2]}` y muestra el resultado `17` de la respuesta. El [README del backend](https://github.com/JohhanPC/calculator-backend#uso-de-la-api) incluye ejemplos de solicitudes exitosas y errores.

- React coordina la entrada, el teclado y la pantalla. El modelo de entrada formatea los números y el cliente HTTP gestiona solicitudes, cancelación y errores. La API de Go realiza el cálculo.
- Los errores matemáticos conservan la expresión y muestran una indicación en pantalla. Un aviso debajo de la calculadora explica el problema. Los fallos transitorios permiten reintentar.
- Las peticiones usan rutas relativas para que el mismo frontend funcione con el proxy de Vite en desarrollo y con Nginx en Docker.

## Compilación y pruebas

Desde `calculator-frontend`, después de `npm ci`:

```sh
npm run build
npm test -- --run --coverage
```

Pasaron **28 pruebas**. El mínimo exigido por la configuración de cobertura es 80 % en cada métrica.

| Métrica | Cobertura |
| --- | ---: |
| Líneas | 96,72 % |
| Sentencias | 96,72 % |
| Ramas | 90,09 % |
| Funciones | 89,47 % |

Para validar el contrato publicado y ejecutar las pruebas de navegador, deja Compose en ejecución y corre:

```sh
npx playwright install chromium
npm run test:e2e
```

Las pruebas apuntan a `http://127.0.0.1:3000` por defecto. Si cambias el puerto, ajusta la variable de entorno `E2E_BASE_URL`.
