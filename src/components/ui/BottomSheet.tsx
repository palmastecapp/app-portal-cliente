import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { cn } from '@/utils/cn';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  fullHeight?: boolean;
  maxHeightPct?: number;
  hideHeader?: boolean;
  contentClassName?: string;
  children: React.ReactNode;
}

const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 750;

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  icon,
  headerRight,
  fullHeight = false,
  maxHeightPct = 0.88,
  hideHeader = false,
  contentClassName,
  children,
}) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const maxHeightPx = Math.round(windowHeight * maxHeightPct);

  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(windowHeight));
  const [rendered, setRendered] = useState(visible);

  if (visible && !rendered) {
    setRendered(true);
  }

  const isClosingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const windowHeightRef = useRef(windowHeight);

  useEffect(() => {
    onCloseRef.current = onClose;
    windowHeightRef.current = windowHeight;
  });

  const runCloseAnimation = useCallback(
    (notifyParent: boolean) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: windowHeightRef.current,
          duration: 220,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        isClosingRef.current = false;
        setRendered(false);
        if (notifyParent) {
          onCloseRef.current();
        }
      });
    },
    [backdropOpacity, translateY]
  );

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      backdropOpacity.setValue(0);
      translateY.setValue(windowHeightRef.current);
      const id = requestAnimationFrame(() => {
        Animated.parallel([
          Animated.timing(backdropOpacity, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
      return () => cancelAnimationFrame(id);
    }

    if (rendered) {
      runCloseAnimation(false);
    }
    return undefined;
  }, [visible, rendered, backdropOpacity, translateY, runCloseAnimation]);

  const handleRequestClose = useCallback(() => {
    runCloseAnimation(true);
  }, [runCloseAnimation]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetY(6)
        .failOffsetX([-24, 24])
        // eslint-disable-next-line react-hooks/refs -- executado apenas durante o gesto
        .onUpdate((event) => {
          const dy = Math.max(0, event.translationY);
          translateY.setValue(dy);
          const progress = Math.min(1, dy / (windowHeightRef.current * 0.55));
          backdropOpacity.setValue(1 - progress);
        })
        // eslint-disable-next-line react-hooks/refs -- executado apenas ao finalizar o gesto
        .onEnd((event) => {
          if (
            event.translationY > DISMISS_DISTANCE ||
            event.velocityY > DISMISS_VELOCITY
          ) {
            runCloseAnimation(true);
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 0,
                speed: 22,
              }),
              Animated.timing(backdropOpacity, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
              }),
            ]).start();
          }
        }),
    [backdropOpacity, translateY, runCloseAnimation]
  );

  if (!rendered) return null;

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 justify-end">
          {/* Fundo translúcido com fade suave independente do slide do drawer */}
          <Animated.View
            style={{ opacity: backdropOpacity }}
            className="absolute inset-0 bg-slate-900/50"
          >
            <Pressable
              className="flex-1"
              onPress={handleRequestClose}
              accessibilityLabel="Fechar painel"
            />
          </Animated.View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="w-full justify-end"
            pointerEvents="box-none"
          >
            <Animated.View
              style={{
                maxHeight: maxHeightPx,
                height: fullHeight ? maxHeightPx : undefined,
                paddingBottom: Math.max(insets.bottom, 12),
                transform: [{ translateY }],
              }}
              className="w-full bg-slate-50 rounded-t-2xl border-t border-slate-200 overflow-hidden shadow-2xl"
            >
              {/* Área arrastável (Drag Handle + Cabeçalho) com gesto nativo RNGH */}
              <GestureDetector gesture={panGesture}>
                <View className="bg-white shrink-0">
                  <View className="items-center pt-2.5 pb-1.5">
                    <View className="w-12 h-1.5 rounded-full bg-slate-300" />
                  </View>

                  {!hideHeader ? (
                    <View className="border-b border-slate-200 px-4 pt-1 pb-3 flex-row items-center justify-between">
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

                      <View className="flex-row items-center gap-2">
                        {headerRight}
                        <Pressable
                          onPress={handleRequestClose}
                          hitSlop={10}
                          className="p-1.5 rounded-lg bg-slate-100 active:bg-slate-200"
                          accessibilityLabel="Fechar"
                        >
                          <X size={18} color="#475569" />
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </View>
              </GestureDetector>

              <View
                style={fullHeight ? { flex: 1 } : { flexShrink: 1 }}
                className={cn(contentClassName)}
              >
                {children}
              </View>
            </Animated.View>
          </KeyboardAvoidingView>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};
