import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, HelperText } from 'react-native-paper';
import { isValidBarcode } from '@/utils/barcode';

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
        left={
          <TextInput.Icon
            icon="barcode-scan"
            size={22}
          />
        }
        right={
          barcode ? (
            <TextInput.Icon
              icon="close-circle"
              size={20}
              onPress={() => {
                setBarcode('');
                setShowError(false);
              }}
            />
          ) : null
        }
      />
      <HelperText type="error" visible={showError}>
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
    backgroundColor: 'white',
    fontSize: 16,
  },
  inputError: {
    borderColor: '#ef4444',
  },
});
