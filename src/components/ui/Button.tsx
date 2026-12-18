import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  Text,
  View,
} from 'react-native';
import { cn } from '@/utils/cn';
import { isTextOnlyChildren } from '@/utils/textChildren';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  className?: string;
  textClassName?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 active:bg-brand-700',
  secondary: 'bg-slate-100 active:bg-slate-200',
  outline: 'bg-white border border-slate-300 active:bg-slate-50',
  ghost: 'bg-transparent active:bg-slate-100',
  danger: 'bg-rose-600 active:bg-rose-700',
};

const TEXT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-slate-800',
  outline: 'text-slate-700',
  ghost: 'text-slate-700',
  danger: 'text-white',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 rounded-lg',
  md: 'h-11 px-4 rounded-xl',
  lg: 'h-12 px-5 rounded-xl',
};

const TEXT_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  leftIcon,
  rightIcon,
  className,
  textClassName,
  ...rest
}) => {
  const isDisabled = Boolean(disabled || isLoading);
  const spinnerColor = variant === 'primary' || variant === 'danger' ? '#ffffff' : '#2563eb';

  return (
    <Pressable
      disabled={isDisabled}
      className={cn(
        'flex-row items-center justify-center gap-2',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        isDisabled && 'opacity-50',
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {leftIcon ? <View>{leftIcon}</View> : null}
          {isTextOnlyChildren(children) ? (
            <Text
              className={cn(
                'font-sans-semibold text-center',
                TEXT_CLASSES[variant],
                TEXT_SIZE_CLASSES[size],
                textClassName
              )}
            >
              {children}
            </Text>
          ) : Array.isArray(children) ? (
            children.map((child, idx) =>
              typeof child === 'string' || typeof child === 'number' ? (
                <Text
                  key={idx}
                  className={cn(
                    'font-sans-semibold text-center',
                    TEXT_CLASSES[variant],
                    TEXT_SIZE_CLASSES[size],
                    textClassName
                  )}
                >
                  {child}
                </Text>
              ) : (
                <React.Fragment key={idx}>{child}</React.Fragment>
              )
            )
          ) : (
            children
          )}
          {rightIcon ? <View>{rightIcon}</View> : null}
        </>
      )}
    </Pressable>
  );
};
