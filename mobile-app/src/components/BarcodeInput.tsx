import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, HelperText } from 'react-native-paper';
import { isValidBarcode } from '@/utils/barcode';
import { LGColors, LGRadius } from '@/theme/liquidGlass';
import LGIcon from '@/components/LGIcon';

interface BarcodeInputProps {
  onSubmit: (barcode: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function BarcodeInput({
  onSubmit,
  placeholder = '输入条码编号',
  disabled = false,
}: BarcodeInputProps) {
  const [barcode, setBarcode] = useState('');
  const [showError, setShowError] = useState(false);

  const handleSubmit = () => {
    const trimmed = barcode.trim();
    if (!trimmed) return;

    if (!isValidBarcode(trimmed)) {
      setShowError(true);
      return;
    }

    setShowError(false);
    onSubmit(trimmed);
    setBarcode('');
  };

  const handleChangeText = (text: string) => {
    setBarcode(text);
    if (showError) {
      setShowError(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        value={barcode}
        onChangeText={handleChangeText}
        onSubmitEditing={handleSubmit}
        placeholder={placeholder}
        mode="outlined"
        disabled={disabled}
        error={showError}
        keyboardType="ascii-capable"
        autoCapitalize="characters"
        returnKeyType="done"
        style={[
          styles.input,
          showError && styles.inputError,
        ]}
        outlineColor={LGColors.border}
        activeOutlineColor={LGColors.primary}
        textColor={LGColors.textPrimary}
        placeholderTextColor={LGColors.textMuted}
        left={
          <TextInput.Icon
            icon={() => <LGIcon name="barcode-scan" size={22} color={LGColors.secondary} />}
          />
        }
        right={
          barcode ? (
            <TextInput.Icon
              icon={() => <LGIcon name="close-circle" size={20} color={LGColors.textMuted} />}
              onPress={() => {
                setBarcode('');
                setShowError(false);
              }}
            />
          ) : null
        }
      />
      <HelperText type="error" visible={showError} style={styles.helperText}>
        条码格式不正确，应为 SP + 日期 + 序号（如 SP20260331001）
      </HelperText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  input: {
    backgroundColor: LGColors.bgInput,
    fontSize: 16,
  },
  inputError: {
    borderColor: LGColors.error,
  },
  helperText: {
    color: LGColors.error,
  },
});
