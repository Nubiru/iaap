# Vanilla Gold Curing System — Rebuild en Next.js (OOP + SOLID)

Reconstrucción del **Simulador de Producción y Curado de Esencia de Vainilla**
(el proyecto original en Vite/React de este repositorio) sobre **Next.js**,
manteniendo el dominio modelado con **POO** y **principios SOLID**, pero
llevándolo a una arquitectura por capas con persistencia y pruebas.

> Esta carpeta es una propuesta de rebuild aportada por **Nubiru** (Gabriel
> Osemberg). Convive como subcarpeta junto al proyecto Vite original, sin
> modificarlo.

## Stack

- **Next.js** (App Router) + **TypeScript**
- **Prisma** (persistencia, SQLite en desarrollo)
- **Jest** (pruebas unitarias)
- **Biome** (lint/format)

## Estructura

```
vanilla-next/
├── app/             Rutas y API (App Router de Next.js)
├── domain/          Núcleo OOP/SOLID (entidades, lógica del curado)
├── application/     Casos de uso / orquestación
├── infrastructure/  Implementaciones concretas (persistencia, adapters)
├── components/      UI (React)
├── hooks/           Hooks de React
├── prisma/          Esquema y migraciones
├── tests/           Pruebas (Jest)
└── docs/            Documentación del rebuild
```

## Cómo ejecutarlo

```bash
cd vanilla-next
npm install
npm run dev      # http://localhost:3000
npm test         # pruebas con Jest
```

> Nota: el archivo `.env` (cadena de conexión de Prisma) y la base `dev.db` no
> se incluyen — se generan localmente. Ver `prisma/` para el esquema.
