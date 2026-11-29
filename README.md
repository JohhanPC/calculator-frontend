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

Desde la carpeta padre, levanta los dos servicios:

```sh
docker compose -f calculator-backend/compose.yaml up --build --wait
```

- [Calculadora](http://127.0.0.1:3000/)
- [Swagger UI](http://127.0.0.1:3000/docs/)

Para detenerlos, ejecuta `docker compose -f calculator-backend/compose.yaml down` desde la misma carpeta. El [README del backend](https://github.com/JohhanPC/calculator-backend/blob/main/README.md) explica la configuración de Compose y de la API.

## Desarrollo local

Usa Node.js 24 con npm. Arranca la API en el puerto 8080 siguiendo el README del backend. Desde `calculator-frontend`, ejecuta:

```sh
npm ci
npm run dev
```

Abre la URL que imprime Vite, normalmente [http://localhost:5173/](http://localhost:5173/). Vite redirige las peticiones de la API a `http://127.0.0.1:8080`. Puedes cambiar ese destino con la variable de entorno `CALCULATOR_API_PROXY`.

## Compilación y pruebas

Desde `calculator-frontend`, después de `npm ci`:

```sh
npm run build
npm test -- --run --coverage
```

La cobertura exige un mínimo de 80 % en líneas, sentencias, ramas y funciones. Para validar el contrato publicado y ejecutar las pruebas de navegador, deja Compose en ejecución y corre:

```sh
npx playwright install chromium
npm run test:e2e
```

Las pruebas apuntan a `http://127.0.0.1:3000` por defecto. Si cambias el puerto, ajusta la variable de entorno `E2E_BASE_URL`.
