import React from 'react';
import { Text, View } from 'react-native';
import { cn } from '@/utils/cn';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}) => {
  return (
    <View
      className={cn(
        'items-center justify-center py-12 px-6 bg-white rounded-2xl border border-slate-200',
        className
      )}
    >
      {icon ? (
        <View className="w-12 h-12 rounded-2xl bg-slate-100 items-center justify-center mb-3">
          {icon}
        </View>
      ) : null}
      <Text className="text-base font-sans-semibold text-slate-900 text-center">
        {title}
      </Text>
      {description ? (
        <Text className="text-xs font-sans text-slate-500 text-center mt-1.5 leading-5">
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button variant="outline" size="sm" onPress={onAction} className="mt-4">
          {actionLabel}
        </Button>
      ) : null}
    </View>
  );
};
