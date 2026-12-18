import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Package } from 'lucide-react-native';
import { getAuthenticatedProductImageUri } from '@/utils/platformFile';

interface AuthenticatedProductImageProps {
  imagePath?: string | null;
  size?: number;
}

export const AuthenticatedProductImage: React.FC<AuthenticatedProductImageProps> = ({
  imagePath,
  size = 44,
}) => {
  const [resolved, setResolved] = useState<{ path: string; uri: string | null } | null>(null);

  useEffect(() => {
    let active = true;
    if (!imagePath) return;
    getAuthenticatedProductImageUri(imagePath).then((uri) => {
      if (active) setResolved({ path: imagePath, uri });
    });
    return () => {
      active = false;
    };
  }, [imagePath]);

  const uri = imagePath && resolved?.path === imagePath ? resolved.uri : null;

  if (!uri) {
    return (
      <View
        style={{ width: size, height: size }}
        className="rounded-lg bg-slate-100 border border-slate-200 items-center justify-center shrink-0"
      >
        <Package size={18} color="#94a3b8" />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: 8 }}
      contentFit="cover"
    />
  );
};
