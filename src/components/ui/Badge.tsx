import React from 'react';
import { Text, View } from 'react-native';
import { cn } from '@/utils/cn';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'brand' | 'purple';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  textClassName?: string;
}

const CONTAINER_VARIANTS: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 border-emerald-200',
  warning: 'bg-amber-50 border-amber-200',
  danger: 'bg-rose-50 border-rose-200',
  neutral: 'bg-slate-100 border-slate-200',
  brand: 'bg-brand-50 border-brand-200',
  purple: 'bg-purple-50 border-purple-200',
};

const TEXT_VARIANTS: Record<BadgeVariant, string> = {
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-rose-700',
  neutral: 'text-slate-600',
  brand: 'text-brand-700',
  purple: 'text-purple-700',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  className,
  textClassName,
}) => {
  return (
    <View
      className={cn(
        'px-2 py-0.5 rounded-md border self-start flex-row items-center',
        CONTAINER_VARIANTS[variant],
        className
      )}
    >
      {children !== null && children !== undefined && children !== '' ? (
        <Text
          className={cn(
            'text-[11px] font-sans-semibold',
            TEXT_VARIANTS[variant],
            textClassName
          )}
        >
          {children}
        </Text>
      ) : null}
    </View>
  );
};
