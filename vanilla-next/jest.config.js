/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  transform: {
    // Transpile-only (vía isolatedModules en tsconfig.jest.json): el type-check
    // lo hace `tsc --noEmit` en `qa`. Evita cargar los tipos generados de Prisma
    // (lento) por cada archivo de test.
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.jest.json' }],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  clearMocks: true,
};
