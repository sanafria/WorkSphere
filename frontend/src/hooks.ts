import { useApi } from './api';

export const useStudentOverview = () => useApi<any>('/student/me/overview');
export const useUnread = () => useApi<number>('/notifications/my-notifications', (j) => j.data?.unread_count || 0);
export const list = (d: any): any[] => (Array.isArray(d) ? d : []);
