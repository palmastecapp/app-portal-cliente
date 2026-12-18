import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { cn } from '@/utils/cn';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  fullHeight?: boolean;
  maxHeightPct?: `${number}%`;
  hideHeader?: boolean;
  contentClassName?: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  icon,
  fullHeight = false,
  maxHeightPct = '88%',
  hideHeader = false,
  contentClassName,
  children,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-slate-900/50">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Fechar painel"
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="w-full justify-end"
          pointerEvents="box-none"
        >
          <View
            style={{
              maxHeight: maxHeightPct,
              height: fullHeight ? maxHeightPct : undefined,
              paddingBottom: Math.max(insets.bottom, 12),
            }}
            className="w-full bg-slate-50 rounded-t-2xl border-t border-slate-200 overflow-hidden shadow-2xl"
          >
            {/* Barrinha central (Drag Handle) igual ao portal web mobile */}
            <View className="bg-white items-center pt-2.5 pb-1 shrink-0">
              <View className="w-12 h-1.5 rounded-full bg-slate-300" />
            </View>

            {!hideHeader ? (
              <View className="bg-white border-b border-slate-200 px-4 pt-1.5 pb-3 flex-row items-center justify-between shrink-0">
                <View className="flex-row items-center gap-2.5 flex-1 pr-3">
                  {icon ? <View>{icon}</View> : null}
                  <View className="flex-1">
                    {title ? (
                      <Text
                        className="text-base font-sans-bold text-slate-900"
                        numberOfLines={1}
                      >
                        {title}
                      </Text>
                    ) : null}
                    {subtitle ? (
                      <Text
                        className="text-xs font-sans text-slate-500 mt-0.5"
                        numberOfLines={1}
                      >
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  hitSlop={10}
                  className="p-1.5 rounded-lg bg-slate-100 active:bg-slate-200"
                  accessibilityLabel="Fechar"
                >
                  <X size={18} color="#475569" />
                </Pressable>
              </View>
            ) : null}

            <View className={cn(fullHeight ? 'flex-1' : 'shrink', contentClassName)}>
              {children}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};
