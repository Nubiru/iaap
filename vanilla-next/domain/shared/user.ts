/**
 * Roles autorizados del sistema (SRP de autenticación / permisos).
 */
export type UserRole = 'OPERATOR' | 'TECHNICIAN';

export interface User {
  username: string;
  role: UserRole;
}
