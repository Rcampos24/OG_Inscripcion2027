import type { User } from '@/types';

export function roleLabel(user: User): string {
  if (user.role === 'admin') return 'Administrador';
  if (user.role === 'manager') return user.category ? `Manager · ${user.category}` : 'Manager';
  return `Profesor · ${user.category}`;
}

export function canViewAllCategories(user: User | null): boolean {
  return user?.role === 'admin' || user?.role === 'manager';
}
