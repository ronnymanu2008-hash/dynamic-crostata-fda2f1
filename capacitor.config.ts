import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.focusflow.planner',
  appName: 'FocusFlow Planner',
  webDir: 'dist',
  plugins: {
    LocalNotifications: { iconColor: '#2563eb' },
  },
};

export default config;
