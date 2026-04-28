import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { LGColors, LGRadius } from '@/theme/liquidGlass';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const SCROLL_AREA_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const SPACER_HEIGHT = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

interface DatePickerProps {
  visible: boolean;
  value: string;
  onChange: (date: string) => void;
  onClose: () => void;
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

function generateYears(startYear: number, endYear: number) {
  const years: number[] = [];
  for (let y = startYear; y <= endYear; y++) {
    years.push(y);
  }
  return years;
}

function generateMonths() {
  return Array.from({ length: 12 }, (_, i) => i + 1);
}

function generateDays(year: number, month: number) {
  return Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => i + 1);
}

function padZero(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

export default function DatePicker({
  visible,
  value,
  onChange,
  onClose,
  title = '选择日期',
  confirmText = '确定',
  cancelText = '取消',
}: DatePickerProps) {
  const parsedDate = value ? new Date(value) : new Date();
  const initialYear = parsedDate.getFullYear();
  const initialMonth = parsedDate.getMonth() + 1;
  const initialDay = parsedDate.getDate();

  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [selectedDay, setSelectedDay] = useState(initialDay);

  const years = generateYears(2020, 2030);
  const months = generateMonths();
  const days = generateDays(selectedYear, selectedMonth);

  const yearScrollRef = useRef<ScrollView>(null);
  const monthScrollRef = useRef<ScrollView>(null);
  const dayScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (visible) {
      setSelectedYear(initialYear);
      setSelectedMonth(initialMonth);
      setSelectedDay(initialDay);

      setTimeout(() => {
        const yearIndex = years.indexOf(initialYear);
        const monthIndex = months.indexOf(initialMonth);
        const dayIndex = days.indexOf(initialDay);

        if (yearScrollRef.current && yearIndex >= 0) {
          yearScrollRef.current.scrollTo({ y: yearIndex * ITEM_HEIGHT, animated: false });
        }
        if (monthScrollRef.current && monthIndex >= 0) {
          monthScrollRef.current.scrollTo({ y: monthIndex * ITEM_HEIGHT, animated: false });
        }
        if (dayScrollRef.current && dayIndex >= 0) {
          dayScrollRef.current.scrollTo({ y: dayIndex * ITEM_HEIGHT, animated: false });
        }
      }, 50);
    }
  }, [visible, value]);

  const handleDayChange = useCallback((newYear: number, newMonth: number) => {
    const maxDays = new Date(newYear, newMonth, 0).getDate();
    setSelectedDay(prev => prev > maxDays ? maxDays : prev);
  }, []);

  const handleScroll = useCallback((items: number[], setter: (val: number) => void) => {
    return (event: any) => {
      const y = event.nativeEvent.contentOffset.y;
      const index = Math.round(y / ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(index, items.length - 1));
      setter(items[clampedIndex]);
    };
  }, []);

  const handleMonthScroll = useCallback((event: any) => {
    const y = event.nativeEvent.contentOffset.y;
    const index = Math.round(y / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(index, months.length - 1));
    const newMonth = months[clampedIndex];
    setSelectedMonth(newMonth);
    handleDayChange(selectedYear, newMonth);
  }, [selectedYear, months, handleDayChange]);

  const handleYearScroll = useCallback((event: any) => {
    const y = event.nativeEvent.contentOffset.y;
    const index = Math.round(y / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(index, years.length - 1));
    const newYear = years[clampedIndex];
    setSelectedYear(newYear);
    handleDayChange(newYear, selectedMonth);
  }, [selectedMonth, years, handleDayChange]);

  const handleConfirm = () => {
    const dateStr = `${selectedYear}-${padZero(selectedMonth)}-${padZero(selectedDay)}`;
    onChange(dateStr);
    onClose();
  };

  const renderPickerColumn = (
    scrollRef: React.RefObject<ScrollView | null>,
    items: number[],
    selectedItem: number,
    onScroll: (event: any) => void,
    suffix?: string
  ) => {
    const selectedIndex = items.indexOf(selectedItem);
    const offsetY = selectedIndex >= 0 ? selectedIndex * ITEM_HEIGHT : 0;

    return (
      <View style={styles.pickerColumn}>
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentOffset={{ x: 0, y: offsetY }}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
        >
          <View style={{ height: SPACER_HEIGHT }} />
          {items.map((item) => (
            <View key={item} style={styles.pickerItem}>
              <Text
                style={[
                  styles.pickerItemText,
                  item === selectedItem && styles.pickerItemTextSelected,
                ]}
              >
                {padZero(item)}{suffix}
              </Text>
            </View>
          ))}
          <View style={{ height: SPACER_HEIGHT }} />
        </ScrollView>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.overlayBg} activeOpacity={1} onPress={onClose} />
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
              <Text style={styles.cancelText}>{cancelText}</Text>
            </TouchableOpacity>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={handleConfirm} style={styles.headerBtn}>
              <Text style={styles.confirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.pickerWrapper}>
            <View style={styles.pickerMask} pointerEvents="none" />
            <View style={styles.pickerHighlight} pointerEvents="none" />
            {renderPickerColumn(
              yearScrollRef,
              years,
              selectedYear,
              handleYearScroll,
              '年'
            )}
            {renderPickerColumn(
              monthScrollRef,
              months,
              selectedMonth,
              handleMonthScroll,
              '月'
            )}
            {renderPickerColumn(
              dayScrollRef,
              days,
              selectedDay,
              handleScroll(days, setSelectedDay),
              '日'
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  overlayBg: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    backgroundColor: LGColors.bgCardSolid,
    borderTopLeftRadius: LGRadius.lg,
    borderTopRightRadius: LGRadius.lg,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: LGColors.borderSubtle,
  },
  headerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.textPrimary,
  },
  cancelText: {
    fontSize: 15,
    color: LGColors.textMuted,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: LGColors.primary,
  },
  pickerWrapper: {
    flexDirection: 'row',
    height: SCROLL_AREA_HEIGHT,
    position: 'relative',
  },
  pickerMask: {
    ...StyleSheet.absoluteFillObject,
    borderTopWidth: SPACER_HEIGHT,
    borderBottomWidth: SPACER_HEIGHT,
    borderTopColor: 'rgba(0,0,0,0.05)',
    borderBottomColor: 'rgba(0,0,0,0.05)',
    pointerEvents: 'none',
  },
  pickerHighlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: SPACER_HEIGHT,
    height: ITEM_HEIGHT,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: LGColors.primary,
    opacity: 0.3,
    pointerEvents: 'none',
  },
  pickerColumn: {
    flex: 1,
    height: SCROLL_AREA_HEIGHT,
  },
  pickerItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    fontSize: 16,
    color: LGColors.textMuted,
  },
  pickerItemTextSelected: {
    fontSize: 18,
    fontWeight: '700',
    color: LGColors.textPrimary,
  },
});
