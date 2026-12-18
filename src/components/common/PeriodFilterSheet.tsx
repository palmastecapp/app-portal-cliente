import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FilterX,
} from 'lucide-react-native';
import { PeriodFilter } from '@/types/finance';
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  formatDateToBR,
  getCalendarDaysForMonth,
  getPresetOptions,
  parseBRDateToISO,
  parseISODate,
} from '@/utils/dateUtils';
import { formatDateInputBR } from '@/utils/masks';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { cn } from '@/utils/cn';

interface PeriodFilterSheetProps {
  visible: boolean;
  value: PeriodFilter;
  title?: string;
  onApply: (period: PeriodFilter) => void;
  onClose: () => void;
}

export const PeriodFilterSheet: React.FC<PeriodFilterSheetProps> = ({
  visible,
  value,
  title = 'Filtrar por Vencimento',
  onApply,
  onClose,
}) => {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      contentClassName="bg-white"
    >
      {visible ? (
        <PeriodFilterSheetContent value={value} onApply={onApply} onClose={onClose} />
      ) : null}
    </BottomSheet>
  );
};

const PeriodFilterSheetContent: React.FC<
  Omit<PeriodFilterSheetProps, 'visible' | 'title'>
> = ({ value, onApply, onClose }) => {
  const presets = useMemo(() => getPresetOptions(), []);
  const initialDate = value.startDate ? parseISODate(value.startDate) : new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [pickerMode, setPickerMode] = useState<'none' | 'month' | 'year'>('none');

  const [selectedPreset, setSelectedPreset] = useState(value.preset);
  const [rangeStart, setRangeStart] = useState<string | undefined>(value.startDate);
  const [rangeEnd, setRangeEnd] = useState<string | undefined>(value.endDate);
  const [startBr, setStartBr] = useState(
    value.startDate ? formatDateToBR(value.startDate) : ''
  );
  const [endBr, setEndBr] = useState(
    value.endDate ? formatDateToBR(value.endDate) : ''
  );

  const days = useMemo(
    () => getCalendarDaysForMonth(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 11 }, (_, i) => current - 5 + i);
  }, []);

  const applyAndClose = (next: PeriodFilter) => {
    onApply(next);
    onClose();
  };

  const handlePresetPress = (presetValue: PeriodFilter['preset']) => {
    const option = presets.find((p) => p.value === presetValue);
    if (!option) return;
    const range = option.getRange();
    setSelectedPreset(option.value);
    setRangeStart(range.startDate);
    setRangeEnd(range.endDate);
    setStartBr(range.startDate ? formatDateToBR(range.startDate) : '');
    setEndBr(range.endDate ? formatDateToBR(range.endDate) : '');
    if (range.startDate) {
      const d = parseISODate(range.startDate);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
    applyAndClose({
      preset: option.value,
      startDate: range.startDate,
      endDate: range.endDate,
    });
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayPress = (iso: string) => {
    if (!rangeStart || (rangeStart && rangeEnd)) {
      setSelectedPreset('custom');
      setRangeStart(iso);
      setRangeEnd(undefined);
      setStartBr(formatDateToBR(iso));
      setEndBr('');
      return;
    }

    const start = iso < rangeStart ? iso : rangeStart;
    const end = iso < rangeStart ? rangeStart : iso;
    setSelectedPreset('custom');
    setRangeStart(start);
    setRangeEnd(end);
    setStartBr(formatDateToBR(start));
    setEndBr(formatDateToBR(end));
    onApply({ preset: 'custom', startDate: start, endDate: end });
  };

  const handleStartInputChange = (raw: string) => {
    const formatted = formatDateInputBR(raw);
    setStartBr(formatted);
    if (formatted.length === 10) {
      const iso = parseBRDateToISO(formatted);
      if (iso) {
        setSelectedPreset('custom');
        setRangeStart(iso);
        const d = parseISODate(iso);
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
        if (rangeEnd && iso <= rangeEnd) {
          onApply({ preset: 'custom', startDate: iso, endDate: rangeEnd });
        }
      }
    }
  };

  const handleEndInputChange = (raw: string) => {
    const formatted = formatDateInputBR(raw);
    setEndBr(formatted);
    if (formatted.length === 10) {
      const iso = parseBRDateToISO(formatted);
      if (iso) {
        setSelectedPreset('custom');
        setRangeEnd(iso);
        if (rangeStart && rangeStart <= iso) {
          onApply({ preset: 'custom', startDate: rangeStart, endDate: iso });
        }
      }
    }
  };

  return (
    <View className="bg-white">
      {/* Pills horizontais de atalhos rápidos */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}
        className="border-b border-slate-100"
      >
        {presets.map((p) => {
          const active = selectedPreset === p.value;
          return (
            <Pressable
              key={p.value}
              onPress={() => handlePresetPress(p.value)}
              className={cn(
                'px-3.5 py-1.5 rounded-full border',
                active
                  ? 'bg-brand-600 border-brand-600'
                  : 'bg-white border-slate-200'
              )}
            >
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
      </ScrollView>

      <View className="px-4 pt-3 pb-2 gap-3">
        {/* Controles de navegação Mês / Ano */}
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={handlePrevMonth}
            className="w-9 h-9 rounded-lg border border-slate-200 bg-white items-center justify-center active:bg-slate-50"
            accessibilityLabel="Mês anterior"
          >
            <ChevronLeft size={16} color="#475569" />
          </Pressable>

          <Pressable
            onPress={() => setPickerMode(pickerMode === 'month' ? 'none' : 'month')}
            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-white flex-row items-center justify-between"
          >
            <Text className="text-xs font-sans-semibold text-slate-800">
              {MONTH_NAMES[viewMonth]}
            </Text>
            <ChevronDown size={14} color="#64748b" />
          </Pressable>

          <Pressable
            onPress={() => setPickerMode(pickerMode === 'year' ? 'none' : 'year')}
            className="w-24 h-9 px-3 rounded-lg border border-slate-200 bg-white flex-row items-center justify-between"
          >
            <Text className="text-xs font-numeric-bold text-slate-800">
              {viewYear}
            </Text>
            <ChevronDown size={14} color="#64748b" />
          </Pressable>

          <Pressable
            onPress={handleNextMonth}
            className="w-9 h-9 rounded-lg border border-slate-200 bg-white items-center justify-center active:bg-slate-50"
            accessibilityLabel="Próximo mês"
          >
            <ChevronRight size={16} color="#475569" />
          </Pressable>
        </View>

        {pickerMode === 'month' ? (
          <View className="flex-row flex-wrap gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-200">
            {MONTH_NAMES.map((name, idx) => (
              <Pressable
                key={name}
                onPress={() => {
                  setViewMonth(idx);
                  setPickerMode('none');
                }}
                className={cn(
                  'w-[31%] py-2 rounded-lg items-center',
                  idx === viewMonth ? 'bg-brand-600' : 'bg-white border border-slate-200'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-sans-semibold',
                    idx === viewMonth ? 'text-white' : 'text-slate-700'
                  )}
                >
                  {name.slice(0, 3)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : pickerMode === 'year' ? (
          <View className="flex-row flex-wrap gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-200">
            {years.map((yr) => (
              <Pressable
                key={yr}
                onPress={() => {
                  setViewYear(yr);
                  setPickerMode('none');
                }}
                className={cn(
                  'w-[23%] py-2 rounded-lg items-center',
                  yr === viewYear ? 'bg-brand-600' : 'bg-white border border-slate-200'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-numeric-bold',
                    yr === viewYear ? 'text-white' : 'text-slate-700'
                  )}
                >
                  {yr}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            {/* Cabeçalho da semana */}
            <View className="flex-row">
              {WEEKDAY_NAMES.map((wd) => (
                <View key={wd} className="flex-1 items-center py-1">
                  <Text className="text-[11px] font-sans-semibold text-slate-500">
                    {wd}
                  </Text>
                </View>
              ))}
            </View>

            {/* Grade do calendário (6 semanas) */}
            <View className="gap-1">
              {Array.from({ length: 6 }, (_, weekIdx) => (
                <View key={weekIdx} className="flex-row items-center">
                  {days.slice(weekIdx * 7, weekIdx * 7 + 7).map((d) => {
                    const isStart = Boolean(rangeStart && d.isoString === rangeStart);
                    const isEnd = Boolean(rangeEnd && d.isoString === rangeEnd);
                    const isSelectedEdge = isStart || isEnd;
                    const isInRange = Boolean(
                      rangeStart &&
                        rangeEnd &&
                        d.isoString > rangeStart &&
                        d.isoString < rangeEnd
                    );

                    return (
                      <View
                        key={d.isoString}
                        className={cn(
                          'flex-1 items-center justify-center py-0.5',
                          isInRange && 'bg-brand-50',
                          isStart && rangeEnd && rangeStart !== rangeEnd && 'bg-brand-50 rounded-l-lg',
                          isEnd && rangeStart && rangeStart !== rangeEnd && 'bg-brand-50 rounded-r-lg'
                        )}
                      >
                        <Pressable
                          onPress={() => handleDayPress(d.isoString)}
                          className={cn(
                            'w-9 h-9 rounded-lg items-center justify-center',
                            isSelectedEdge && 'bg-brand-600',
                            !isSelectedEdge && d.isToday && 'border border-brand-400 bg-white'
                          )}
                        >
                          <Text
                            className={cn(
                              'text-xs font-numeric-bold',
                              isSelectedEdge
                                ? 'text-white'
                                : d.isToday
                                ? 'text-brand-700'
                                : d.isCurrentMonth
                                ? 'text-slate-900'
                                : 'text-slate-300'
                            )}
                          >
                            {d.dayNumber}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </>
        )}

        {/* Campos de data inicial e final */}
        <View className="flex-row items-center gap-2 pt-2 border-t border-slate-100">
          <TextInput
            value={startBr}
            onChangeText={handleStartInputChange}
            placeholder="DD/MM/AAAA"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
            maxLength={10}
            className="flex-1 h-10 rounded-lg border border-slate-200 bg-white px-3 text-center text-xs font-numeric-bold text-slate-900"
          />
          <Text className="text-slate-400 font-sans-bold">-</Text>
          <TextInput
            value={endBr}
            onChangeText={handleEndInputChange}
            placeholder="DD/MM/AAAA"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
            maxLength={10}
            className="flex-1 h-10 rounded-lg border border-slate-200 bg-white px-3 text-center text-xs font-numeric-bold text-slate-900"
          />
        </View>

        {/* Botão Limpar filtro */}
        <Pressable
          onPress={() => applyAndClose({ preset: 'all' })}
          className="flex-row items-center justify-center gap-1.5 py-2.5 active:opacity-60"
        >
          <FilterX size={15} color="#64748b" />
          <Text className="text-xs font-sans-semibold text-slate-600">
            Limpar filtro
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
