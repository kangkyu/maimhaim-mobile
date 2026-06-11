import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

// A lightweight dropdown: a pressable chip showing the current label; tapping opens a modal list.
// Avoids the native-picker dependency and behaves identically on iOS/Android.
//
// Props:
//   value           current value
//   onChange(value) selection callback
//   options         [{ value, label }]
//   placeholder     shown when value matches no option
//   style           extra style for the trigger
//   title           modal header
export default function Select({ value, onChange, options, placeholder = '선택…', style, title }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <>
      <Pressable style={[styles.trigger, style]} onPress={() => setOpen(true)}>
        <Text numberOfLines={1} style={styles.triggerText}>
          {current ? current.label : placeholder}
        </Text>
        <Text style={styles.caret}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
            <ScrollView>
              {options.map((o) => {
                const active = o.value === value;
                return (
                  <Pressable key={String(o.value)} style={styles.option}
                             onPress={() => { onChange(o.value); setOpen(false); }}>
                    <Text style={[styles.optionText, active && styles.optionActive]}>{o.label}</Text>
                    {active ? <Text style={styles.check}>✓</Text> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    paddingVertical: 8, paddingHorizontal: 10, backgroundColor: colors.card,
  },
  triggerText: { color: colors.text, fontSize: 14, flexShrink: 1 },
  caret: { color: colors.textMuted, fontSize: 11 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: 12, maxHeight: '70%', paddingVertical: 8 },
  sheetTitle: { fontWeight: '600', fontSize: 15, paddingHorizontal: 16, paddingVertical: 8, color: colors.textStrong },
  option: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12, paddingHorizontal: 16,
  },
  optionText: { fontSize: 15, color: colors.text },
  optionActive: { color: colors.primary, fontWeight: '600' },
  check: { color: colors.primary, fontSize: 15 },
});
