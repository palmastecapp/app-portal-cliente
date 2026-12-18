import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Check, X } from 'lucide-react-native';
import { PeriodFilter } from '@/types/finance';
import {
  formatDateToBR,
  getPresetOptions,
  parseBRDateToISO,
} from '@/utils/dateUtils';
import { formatDateInputBR } from '@/utils/masks';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

interface PeriodFilterSheetProps {
  visible: boolean;
  value: PeriodFilter;
  onApply: (period: PeriodFilter) => void;
  onClose: () => void;
}

export const PeriodFilterSheet: React.FC<PeriodFilterSheetProps> = ({
  visible,
  value,
  onApply,
  onClose,
}) => {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible ? (
        <PeriodFilterSheetContent value={value} onApply={onApply} onClose={onClose} />
      ) : null}
    </Modal>
  );
};

const PeriodFilterSheetContent: React.FC<Omit<PeriodFilterSheetProps, 'visible'>> = ({
  value,
  onApply,
  onClose,
}) => {
  const presets = getPresetOptions();
  const [startBr, setStartBr] = useState(
    value.startDate ? formatDateToBR(value.startDate) : ''
  );
  const [endBr, setEndBr] = useState(
    value.endDate ? formatDateToBR(value.endDate) : ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleApplyCustom = () => {
    const isoStart = startBr.trim() ? parseBRDateToISO(startBr) : undefined;
    const isoEnd = endBr.trim() ? parseBRDateToISO(endBr) : undefined;

    if ((startBr.trim() && !isoStart) || (endBr.trim() && !isoEnd)) {
      setErrorMsg('Informe datas válidas no formato DD/MM/AAAA.');
      return;
    }
    if (isoStart && isoEnd && isoStart > isoEnd) {
      setErrorMsg('A data inicial não pode ser maior que a data final.');
      return;
    }

    onApply({
      preset: isoStart || isoEnd ? 'custom' : 'all',
      startDate: isoStart || undefined,
      endDate: isoEnd || undefined,
    });
    onClose();
  };

  return (
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Calendar size={18} color="#2563eb" />
            <Text className="text-base font-sans-bold text-slate-900">
              Filtrar por Período
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} className="p-1.5 rounded-lg bg-slate-100">
            <X size={18} color="#475569" />
          </Pressable>
        </View>

        <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 16 }}>
          <View className="gap-2">
            <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
              Atalhos Rápidos
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {presets.map((p) => {
                const active = value.preset === p.value;
                return (
                  <Pressable
                    key={p.value}
                    onPress={() => {
                      const range = p.getRange();
                      onApply({
                        preset: p.value,
                        startDate: range.startDate,
                        endDate: range.endDate,
                      });
                      onClose();
                    }}
                    className={cn(
                      'px-3.5 py-2.5 rounded-xl border flex-row items-center gap-1.5',
                      active
                        ? 'bg-brand-600 border-brand-600'
                        : 'bg-white border-slate-200'
                    )}
                  >
                    {active ? <Check size={14} color="#ffffff" /> : null}
                    <Text
                      className={cn(
                        'text-xs font-sans-semibold',
                        active ? 'text-white' : 'text-slate-700'
                      )}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
            <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
              Período Personalizado
            </Text>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Input
                  label="Data Inicial"
                  placeholder="DD/MM/AAAA"
                  keyboardType="numeric"
                  maxLength={10}
                  value={startBr}
                  onChangeText={(txt) => setStartBr(formatDateInputBR(txt))}
                />
              </View>
              <View className="flex-1">
                <Input
                  label="Data Final"
                  placeholder="DD/MM/AAAA"
                  keyboardType="numeric"
                  maxLength={10}
                  value={endBr}
                  onChangeText={(txt) => setEndBr(formatDateInputBR(txt))}
                />
              </View>
            </View>

            {errorMsg ? (
              <Text className="text-xs font-sans text-rose-600">{errorMsg}</Text>
            ) : null}

            <View className="flex-row gap-2 pt-1">
              <Button
                variant="outline"
                size="md"
                className="flex-1"
                onPress={() => {
                  onApply({ preset: 'all' });
                  onClose();
                }}
              >
                Limpar
              </Button>
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                onPress={handleApplyCustom}
              >
                Aplicar Datas
              </Button>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
  );
};
