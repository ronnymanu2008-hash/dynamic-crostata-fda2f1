import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { ReminderEvent } from '../types';

export type Permission = 'granted' | 'denied' | 'default' | 'unsupported';

export const isNative = () => Capacitor.isNativePlatform();

export async function notificationPermission(): Promise<Permission> {
  try {
    if (isNative()) {
      const p = await LocalNotifications.checkPermissions();
      return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'default';
    }
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestNotificationPermission(): Promise<Permission> {
  try {
    if (isNative()) {
      const p = await LocalNotifications.requestPermissions();
      return p.display === 'granted' ? 'granted' : 'denied';
    }
    if (typeof Notification === 'undefined') return 'unsupported';
    return await Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
}

/** Show a browser notification right now (web only). Returns false if it could not be shown. */
export async function showBrowserNotification(ev: Pick<ReminderEvent, 'id' | 'title' | 'body'>): Promise<boolean> {
  if (isNative() || typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.showNotification(ev.title, { body: ev.body, tag: ev.id, icon: './icon.svg' });
    } else {
      new Notification(ev.title, { body: ev.body, tag: ev.id });
    }
    return true;
  } catch {
    return false;
  }
}

const numericId = (s: string): number => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (Math.abs(h) % 2147483646) + 1;
};

/**
 * Android (Capacitor): replace all pending OS notifications with the upcoming reminder schedule,
 * so reminders fire even when the app is closed. No-op on the web.
 */
export async function syncNativeSchedule(events: ReminderEvent[], enabled: boolean): Promise<void> {
  if (!isNative()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications });
    if (!enabled) return;
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;
    const now = Date.now();
    const upcoming = events
      .filter((e) => new Date(e.at).getTime() > now)
      .sort((a, b) => a.at.localeCompare(b.at))
      .slice(0, 60);
    if (!upcoming.length) return;
    await LocalNotifications.schedule({
      notifications: upcoming.map((e) => ({
        id: numericId(e.id),
        title: e.title,
        body: e.body,
        schedule: { at: new Date(e.at), allowWhileIdle: true },
      })),
    });
  } catch (err) {
    console.warn('Could not sync native notifications', err);
  }
}

export async function sendTestNotification(): Promise<boolean> {
  const ev = { id: `test-${Date.now()}`, title: 'FocusFlow test', body: 'Reminders are working.' };
  if (isNative()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          { id: numericId(ev.id), title: ev.title, body: ev.body, schedule: { at: new Date(Date.now() + 3000) } },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }
  return showBrowserNotification(ev);
}
