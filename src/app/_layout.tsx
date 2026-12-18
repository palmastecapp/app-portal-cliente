import '@/global.css';
import React, { useEffect } from 'react';
import { ActivityIndicator, LogBox, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from '@expo-google-fonts/jetbrains-mono';
import { queryClient } from '@/services/queryClient';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { ToastHost } from '@/components/ui/ToastHost';
import { BiometricLockView } from '@/components/auth/BiometricLockView';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Suprime aviso de depreciação do ImageBackground emitido internamente pelo react-native-css-interop (NativeWind v4) no RN 0.88
LogBox.ignoreLogs(['ImageBackground is deprecated']);

function AuthNavigationGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isBootstrapping, isBiometricLocked, user } = useAuthStore();

  useEffect(() => {
    if (isBootstrapping) return;

    const inAuthGroup = segments[0] === '(auth)';
    const mustChangePassword = Boolean(user?.trocaObrigatoria || user?.primeiroAcesso);

    if (!isAuthenticated) {
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (mustChangePassword) {
      router.replace('/(auth)/reset-password?mode=mandatory');
      return;
    }

    if (inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isBootstrapping, user?.trocaObrigatoria, user?.primeiroAcesso, segments, router]);

  if (isBootstrapping) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (isAuthenticated && isBiometricLocked) {
    return <BiometricLockView />;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const hydrateSession = useAuthStore((s) => s.hydrateSession);
  const hydrateNotifications = useNotificationStore((s) => s.hydrate);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);

  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });

  useEffect(() => {
    hydrateSession();
    hydrateNotifications();
  }, [hydrateSession, hydrateNotifications]);

  useEffect(() => {
    if (fontsLoaded && !isBootstrapping) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, isBootstrapping]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <AuthNavigationGate>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f8fafc' } }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="notifications"
                options={{ presentation: 'transparentModal', animation: 'none' }}
              />
              <Stack.Screen name="documents/boleto/[id]" />
              <Stack.Screen name="documents/receipt/[id]" />
            </Stack>
          </AuthNavigationGate>
          <ToastHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
