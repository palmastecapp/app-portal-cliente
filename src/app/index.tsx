import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';

export default function IndexRedirect() {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.trocaObrigatoria || user?.primeiroAcesso) {
    return <Redirect href="/(auth)/reset-password?mode=mandatory" />;
  }

  return <Redirect href="/(tabs)" />;
}
