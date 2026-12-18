import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Check, Filter, Search, X } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { cn } from '@/utils/cn';

export interface SearchFilterOption<T extends string> {
  value: T;
  label: string;
  placeholder: string;
}

interface SearchFilterInputProps<T extends string> {
  value: string;
  onChangeText: (text: string) => void;
  selectedType: T;
  onSelectType: (type: T) => void;
  options: SearchFilterOption<T>[];
  sheetTitle?: string;
}

export function SearchFilterInput<T extends string>({
  value,
  onChangeText,
  selectedType,
  onSelectType,
  options,
  sheetTitle = 'Filtrar busca por',
}: SearchFilterInputProps<T>) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeOption = useMemo(
    () => options.find((opt) => opt.value === selectedType) ?? options[0],
    [options, selectedType]
  );

  const isCustomFilter = selectedType !== 'all';

  const handleSelect = (type: T) => {
    onSelectType(type);
    setSheetOpen(false);
  };

  return (
    <>
      <View className="flex-1 h-11 bg-white rounded-xl border border-slate-200 px-1.5 flex-row items-center gap-1.5">
        <Pressable
          onPress={() => setSheetOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Filtro de busca atual: ${activeOption?.label ?? 'Todos'}`}
          hitSlop={4}
          className={cn(
            'w-8 h-8 rounded-lg items-center justify-center',
            isCustomFilter ? 'bg-brand-50' : 'bg-transparent'
          )}
        >
          <Filter size={16} color={isCustomFilter ? '#2563eb' : '#64748b'} />
        </Pressable>

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={activeOption?.placeholder ?? 'Pesquisar...'}
          placeholderTextColor="#94a3b8"
          className="flex-1 text-xs font-sans text-slate-900 py-0"
          returnKeyType="search"
        />

        {value ? (
          <Pressable
            onPress={() => onChangeText('')}
            accessibilityRole="button"
            accessibilityLabel="Limpar busca"
            hitSlop={8}
            className="p-1.5"
          >
            <X size={15} color="#94a3b8" />
          </Pressable>
        ) : (
          <View className="p-1.5 pointer-events-none">
            <Search size={15} color="#64748b" />
          </View>
        )}
      </View>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={sheetTitle}
      >
        <View className="px-4 py-2 gap-1.5">
          {options.map((opt) => {
            const active = opt.value === selectedType;
            return (
              <Pressable
                key={opt.value}
                onPress={() => handleSelect(opt.value)}
                className={cn(
                  'flex-row items-center justify-between px-3.5 py-3 rounded-xl border',
                  active
                    ? 'bg-brand-50 border-brand-200'
                    : 'bg-white border-slate-100'
                )}
              >
                <Text
                  className={cn(
                    'text-sm',
                    active
                      ? 'font-sans-semibold text-brand-700'
                      : 'font-sans-medium text-slate-700'
                  )}
                >
                  {opt.label}
                </Text>
                {active ? <Check size={18} color="#2563eb" /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </>
  );
}
