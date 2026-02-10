import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, X, Check } from 'lucide-react';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  relatedId?: string;
  createdAt: string;
}

interface NotificationsProps {
  notifications: Notification[];
  onMarkAsRead?: (notificationId: string) => Promise<void>;
  onDismiss?: (notificationId: string) => void;
  autoHideDuration?: number;
}

export function NotificationsComponent({
  notifications,
  onMarkAsRead,
  onDismiss,
  autoHideDuration = 5000
}: NotificationsProps) {
  const [visibleNotifications, setVisibleNotifications] = useState<Set<string>>(
    new Set(notifications.filter(n => !n.read).map(n => n.id))
  );
  const [markingAsRead, setMarkingAsRead] = useState<Set<string>>(new Set());

  const handleMarkAsRead = async (notificationId: string) => {
    setMarkingAsRead(new Set(markingAsRead).add(notificationId));
    try {
      if (onMarkAsRead) {
        await onMarkAsRead(notificationId);
      }
      removeNotification(notificationId);
    } finally {
      const updated = new Set(markingAsRead);
      updated.delete(notificationId);
      setMarkingAsRead(updated);
    }
  };

  const handleDismiss = (notificationId: string) => {
    removeNotification(notificationId);
    if (onDismiss) {
      onDismiss(notificationId);
    }
  };

  const removeNotification = (notificationId: string) => {
    const updated = new Set(visibleNotifications);
    updated.delete(notificationId);
    setVisibleNotifications(updated);
  };

  // Auto-hide notifications
  React.useEffect(() => {
    const timers = Array.from(visibleNotifications).map((notifId) => {
      const notification = notifications.find(n => n.id === notifId);
      if (notification?.read) {
        return setTimeout(() => removeNotification(notifId), autoHideDuration);
      }
      return null;
    });

    return () => {
      timers.forEach(timer => {
        if (timer) clearTimeout(timer);
      });
    };
  }, [visibleNotifications, notifications, autoHideDuration]);

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'MATCH_FOUND':
      case 'MATCH_ACCEPTED':
      case 'MUTUAL_ACCEPTANCE':
        return 'bg-blue-100 border-blue-300';
      case 'PROJECT_APPROVED':
      case 'PAYMENT_COMPLETED':
        return 'bg-green-100 border-green-300';
      case 'PROJECT_REJECTED':
        return 'bg-red-100 border-red-300';
      case 'PROJECT_SUBMITTED':
      case 'PAYMENT_PENDING':
        return 'bg-yellow-100 border-yellow-300';
      default:
        return 'bg-gray-100 border-gray-300';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'MATCH_FOUND':
        return '🎯';
      case 'MATCH_ACCEPTED':
      case 'MUTUAL_ACCEPTANCE':
        return '✅';
      case 'MESSAGE_RECEIVED':
        return '💬';
      case 'PROJECT_SUBMITTED':
        return '📁';
      case 'PROJECT_APPROVED':
        return '✔️';
      case 'PROJECT_REJECTED':
        return '❌';
      case 'PAYMENT_COMPLETED':
        return '💰';
      case 'PAYMENT_PENDING':
        return '⏳';
      default:
        return '🔔';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-md">
      {Array.from(visibleNotifications).map((notifId) => {
        const notification = notifications.find(n => n.id === notifId);
        if (!notification) return null;

        return (
          <Card
            key={notifId}
            className={`border-l-4 p-4 animate-in slide-in-from-top fade-in ${getNotificationColor(
              notification.type
            )}`}
          >
            <div className="flex gap-3">
              <div className="text-xl">{getNotificationIcon(notification.type)}</div>
              <div className="flex-1">
                <p className="font-semibold text-sm">{notification.title}</p>
                <p className="text-sm text-gray-700">{notification.message}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(notification.createdAt).toLocaleTimeString()}
                </p>
              </div>
              <div className="flex gap-1">
                {!notification.read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleMarkAsRead(notifId)}
                    disabled={markingAsRead.has(notifId)}
                    className="h-6 w-6 p-0"
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDismiss(notifId)}
                  className="h-6 w-6 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// Notification Center Component - shows all notifications
export function NotificationCenter({
  notifications,
  onMarkAsRead
}: {
  notifications: Notification[];
  onMarkAsRead?: (notificationId: string) => Promise<void>;
}) {
  const unreadCount = notifications.filter(n => !n.read).length;
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setExpanded(!expanded)}
        className="relative"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center">
            {unreadCount}
          </Badge>
        )}
      </Button>

      {expanded && (
        <div className="absolute right-0 mt-2 w-80 bg-white border rounded-lg shadow-lg p-4 max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="text-center text-gray-500 py-4">No notifications</p>
          ) : (
            <div className="space-y-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded border ${
                    notification.read
                      ? 'bg-gray-50 border-gray-200'
                      : 'bg-blue-50 border-blue-200'
                  } cursor-pointer hover:bg-gray-100`}
                  onClick={() => {
                    if (!notification.read && onMarkAsRead) {
                      onMarkAsRead(notification.id);
                    }
                  }}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{notification.title}</p>
                      <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-1"></div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
