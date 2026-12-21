# Nexo · Pagos familiares

Portal responsive para registrar aportes del plan familiar. Cada integrante escribe su nombre, adjunta su comprobante y pulsa «Ya pagué». Administración consulta y verifica los registros por ciclo.

## Desarrollo

Se requiere Node.js 20.9 o superior.

```bash
npm install
npm run dev
```

Abre http://localhost:3000. Sin DATABASE_URL se activa una demostración local. El código de administración de prueba es 1234. Los datos de demostración viven únicamente en ese navegador y no se sincronizan.

## Datos compartidos y Vercel

1. Crea una base PostgreSQL administrada y copia su URL de conexión.
2. Copia .env.example a .env.local para desarrollo y completa DATABASE_URL y ADMIN_CODE. Usa un código de administración largo y único.
3. Sube el proyecto a un repositorio y créalo como proyecto Next.js en Vercel. Añade las mismas variables de entorno en la configuración del proyecto y despliega.
4. Comparte la URL pública con tus integrantes. En Administración podrás descargar comprobantes y marcar pagos como verificados.

La tabla se crea automáticamente en el primer uso. Los comprobantes se guardan en PostgreSQL como datos codificados. El límite por archivo es 2 MB. Para grupos pequeños es suficiente. Considera almacenamiento de objetos y una política de retención cuando aumente el volumen.

## Ciclos

Se usa la hora de Colombia (America/Bogota). El ciclo comienza el día 21 y termina el día 20 del mes siguiente. El sistema asigna el ciclo según la fecha de envío. Un registro indica que el integrante reportó el pago. Administración debe verificarlo manualmente.

## Comprobaciones

```bash
npm run check
npm run build
```

## Estructura

- app/portal.tsx: interfaz del integrante y administración.
- app/globals.css: diseño adaptable.
- app/api/: recepción, consulta y revisión de comprobantes.
- lib/db.ts: conexión y tabla de PostgreSQL.
- lib/period.ts: cálculo de ciclos.

## Marca

Nexo es el nombre del portal. El recurso visual de Nu proviene de la sala de prensa oficial de Nu: https://nu.com/es/sala-de-prensa

## Ciclos y pruebas

Los ciclos comienzan el 21 a las 00:00 en hora de Colombia y terminan el 20 del mes siguiente. Al registrar un comprobante se puede elegir el ciclo actual o el siguiente para un pago adelantado. Los pagos se verifican manualmente.

Para ejecutar las pruebas de fechas se requiere Node.js 22.6 o superior.

```bash
npm test
npm run check
npm run build
```
