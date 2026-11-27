# Informe de pruebas del frontend

El 27 de noviembre de 2026, en Windows con Node 24.11.0 y npm 11.6.1, pasó el build y pasaron las 28 pruebas. Ocho prueban el componente React mediante Testing Library y jsdom.

```powershell
npm ci
npm run build
npm test -- --run --coverage
```

| Métrica | Resultado | Mínimo |
| --- | ---: | ---: |
| Sentencias | 96,72 % | 80 % |
| Líneas | 96,72 % | 80 % |
| Ramas | 90,09 % | 80 % |
| Funciones | 89,47 % | 80 % |

Las pruebas de componente simulan las respuestas HTTP y cubren operaciones encadenadas, errores, reintentos, cancelación y temas. La prueba de `429` verifica el plazo exacto y la conservación del aviso.

Con Docker Compose escuchando en el puerto 3000, desde el frontend:

```powershell
npm run test:contract
npx playwright install chromium
npm run test:e2e
```

`test:contract` pasó contra el servicio publicado y valida el documento OpenAPI y los esquemas de las cuatro operaciones. En el navegador integrado se comprobó que Swagger ejecuta la suma y que el frontend corregido envía la operación al backend Docker después de alternar Tab y clic. La ejecución automatizada de Playwright con Edge quedó pendiente porque Edge se cerró al iniciar. La revisión visual completa también sigue pendiente.
