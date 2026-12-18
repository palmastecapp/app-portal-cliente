export type NotificationType = 'overdue' | 'due_soon' | 'paid' | 'invoice';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  amount?: number;
  timestamp: string;
  read: boolean;
  orderNumber?: string;
  receivableIds?: string[];
  dueDate?: string;
}
