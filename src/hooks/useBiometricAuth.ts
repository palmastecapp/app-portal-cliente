import { useCallback, useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

export function useBiometricAuth() {
  const [isSupported, setIsSupported] = useState(false);
  const [biometryLabel, setBiometryLabel] = useState('Biometria');
  const isExpoGo =
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
    Constants.appOwnership === 'expo';

  useEffect(() => {
    let mounted = true;
    async function check() {
      if (Platform.OS === 'web') {
        if (mounted) setIsSupported(false);
        return;
      }
      try {
        const [hasHardware, isEnrolled, types] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
          LocalAuthentication.supportedAuthenticationTypesAsync(),
        ]);

        if (!mounted) return;
        setIsSupported(Boolean(hasHardware && isEnrolled));

        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometryLabel(Platform.OS === 'ios' ? 'Face ID' : 'Reconhecimento Facial');
        } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometryLabel(Platform.OS === 'ios' ? 'Touch ID' : 'Impressão Digital');
        } else {
          setBiometryLabel('Biometria');
        }
      } catch {
        if (mounted) setIsSupported(false);
      }
    }
    check();
    return () => {
      mounted = false;
    };
  }, []);

  const authenticate = useCallback(async (promptMessage?: string): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage || 'Confirme sua identidade para acessar o Portal PalmasTec',
        cancelLabel: 'Cancelar',
        fallbackLabel: 'Usar senha do aparelho',
        disableDeviceFallback: false,
      });
      return result.success;
    } catch {
      return false;
    }
  }, []);

  return {
    isSupported,
    biometryLabel,
    isExpoGo,
    authenticate,
  };
}
