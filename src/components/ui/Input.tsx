import React, { useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { cn } from '@/utils/cn';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  isPassword?: boolean;
  containerClassName?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  leftIcon,
  rightElement,
  isPassword = false,
  containerClassName,
  className,
  secureTextEntry,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View className={cn('gap-1.5', containerClassName)}>
      {label ? (
        <Text className="text-xs font-sans-semibold text-slate-700">{label}</Text>
      ) : null}
      <View
        className={cn(
          'h-12 flex-row items-center rounded-xl border bg-white px-3.5 gap-2.5',
          error
            ? 'border-rose-500'
            : focused
            ? 'border-brand-600'
            : 'border-slate-300'
        )}
      >
        {leftIcon ? <View>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor="#94a3b8"
          secureTextEntry={isPassword ? hidden : secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          className={cn(
            'flex-1 text-sm font-sans text-slate-900 py-0',
            className
          )}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            className="p-1"
            accessibilityLabel={hidden ? 'Mostrar senha' : 'Ocultar senha'}
          >
            {hidden ? (
              <Eye size={18} color="#64748b" />
            ) : (
              <EyeOff size={18} color="#64748b" />
            )}
          </Pressable>
        ) : (
          rightElement
        )}
      </View>
      {error ? (
        <Text className="text-xs font-sans text-rose-600">{error}</Text>
      ) : hint ? (
        <Text className="text-xs font-sans text-slate-500">{hint}</Text>
      ) : null}
    </View>
  );
};
