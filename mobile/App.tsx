import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import RootNavigator from './src/navigation/RootNavigator';
import { navigate } from './src/navigation/navigationRef';
import { registerForPushNotifications, addNotificationResponseListener } from './src/services/notifications';
import { useAuthStore } from './src/store';

function AppInner() {
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;

    // Register for push on login
    registerForPushNotifications().catch(console.warn);

    // Handle notification tap — deep-link into Calendar tab
    const sub = addNotificationResponseListener((response) => {
      const data = response.notification.request.content.data as any;
      if (data?.type === 'deadline_24h' || data?.type === 'deadline_7d') {
        navigate('Main', { screen: 'Calendar' });
      }
    });

    return () => sub.remove();
  }, [isAuthenticated]);

  return <RootNavigator />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" backgroundColor="#0f0f18" />
        <AppInner />
        <Toast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
