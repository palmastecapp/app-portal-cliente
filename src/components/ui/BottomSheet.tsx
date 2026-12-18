import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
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
  headerRight?: React.ReactNode;
  fullHeight?: boolean;
  maxHeightPct?: number;
  hideHeader?: boolean;
  contentClassName?: string;
  children: React.ReactNode;
}

const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 0.8;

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
        setRendered(false);
        isClosingRef.current = false;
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

  const panResponder = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs -- callbacks só executam durante gestos, nunca no render
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy >= 0) {
            translateY.setValue(gesture.dy);
            const ratio = Math.max(0, 1 - gesture.dy / (windowHeight * 0.6));
            backdropOpacity.setValue(ratio);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > DISMISS_DISTANCE || gesture.vy > DISMISS_VELOCITY) {
            runCloseAnimation(true);
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 0,
                speed: 20,
              }),
              Animated.timing(backdropOpacity, {
                toValue: 1,
                duration: 160,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.parallel([
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 0,
              speed: 20,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 1,
              duration: 160,
              useNativeDriver: true,
            }),
          ]).start();
        },
      }),
    [backdropOpacity, translateY, runCloseAnimation, windowHeight]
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
            {/* Área arrastável (Drag Handle + Cabeçalho) */}
            <View {...panResponder.panHandlers} className="bg-white shrink-0">
              <View className="items-center pt-2.5 pb-1">
                <View className="w-12 h-1.5 rounded-full bg-slate-300" />
              </View>

              {!hideHeader ? (
                <View className="border-b border-slate-200 px-4 pt-1.5 pb-3 flex-row items-center justify-between">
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

            <View
              style={fullHeight ? { flex: 1 } : { flexShrink: 1 }}
              className={cn(contentClassName)}
            >
              {children}
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};
