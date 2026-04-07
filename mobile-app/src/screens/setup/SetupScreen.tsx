import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import {
  Appbar,
  Text,
  TextInput,
  Button,
  Card,
  Snackbar,
  ActivityIndicator,
  Icon,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useAppConfig } from '../../config/ConfigProvider';
import { isValidUrl, normalizeUrl } from '../../utils/barcode';
import type { RootStackParamList } from '../../navigation/types';

type SetupNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Setup'>;

export default function SetupScreen() {
  const navigation = useNavigation<SetupNavigationProp>();
  const { updateApiUrl, markFirstLaunchCompleted } = useAppConfig();

  const [serverUrl, setServerUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleUrlChange = useCallback((value: string) => {
    setServerUrl(value);
    if (value && !isValidUrl(value)) {
      setUrlError('请输入有效的 URL 地址（http:// 或 https://）');
    } else {
      setUrlError('');
    }
  }, []);

  const handleSave = useCallback(async () => {
    const trimmed = serverUrl.trim();
    if (!trimmed || !isValidUrl(trimmed)) {
      setUrlError('请输入有效的 URL 地址');
      return;
    }

    setIsSaving(true);
    try {
      const normalized = normalizeUrl(trimmed);
      await updateApiUrl(normalized);
      await markFirstLaunchCompleted();

      setSuccessMessage('服务器配置已保存，正在进入系统...');
      setShowSuccess(true);

      // Auto-navigate after short delay
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      }, 1500);
    } catch (error) {
      setUrlError('保存失败，请重试');
    } finally {
      setIsSaving(false);
    }
  }, [serverUrl, updateApiUrl, markFirstLaunchCompleted, navigation]);

  const isFormValid = isValidUrl(serverUrl.trim()) && !isSaving;

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="系统初始化" />
      </Appbar.Header>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo / Icon Area */}
          <View style={styles.iconContainer}>
            <Icon source="server-network" size={64} color="#1976D2" />
          </View>

          {/* Title */}
          <Text variant="headlineMedium" style={styles.title}>
            欢迎使用服装销售系统
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            请先配置服务器地址
          </Text>

          {/* Configuration Card */}
          <Card style={styles.card} elevation={2}>
            <Card.Content>
              <Text variant="titleMedium" style={styles.cardTitle}>
                服务器配置
              </Text>

              <TextInput
                label="服务器地址"
                value={serverUrl}
                onChangeText={handleUrlChange}
                placeholder="http://172.16.1.166:16601"
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                mode="outlined"
                style={styles.input}
                error={!!urlError}
                left={<TextInput.Icon icon="web" />}
                right={
                  serverUrl ? (
                    <TextInput.Icon
                      icon={isValidUrl(serverUrl) ? 'check-circle' : 'alert-circle'}
                      color={isValidUrl(serverUrl) ? '#4CAF50' : '#F44336'}
                    />
                  ) : null
                }
              />

              {urlError ? (
                <Text variant="bodySmall" style={styles.errorText}>
                  {urlError}
                </Text>
              ) : null}

              <Button
                mode="contained"
                onPress={handleSave}
                disabled={!isFormValid}
                style={styles.saveButton}
                contentStyle={styles.saveButtonContent}
                loading={isSaving}
                icon="content-save"
              >
                {isSaving ? '保存中...' : '保存并继续'}
              </Button>
            </Card.Content>
          </Card>

          {/* Help Text */}
          <Text variant="bodySmall" style={styles.helpText}>
            提示：请输入后端服务器的完整地址，包含协议和端口号。
          </Text>
          <Text variant="bodySmall" style={styles.helpText}>
            示例：http://172.16.1.166:16601
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Snackbar */}
      <Snackbar
        visible={showSuccess}
        onDismiss={() => setShowSuccess(false)}
        duration={Snackbar.DURATION_MEDIUM}
        style={styles.snackbar}
      >
        {successMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    elevation: 0,
    backgroundColor: '#1976D2',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    color: '#757575',
    marginBottom: 32,
  },
  card: {
    marginBottom: 24,
  },
  cardTitle: {
    marginBottom: 16,
    fontWeight: '600',
  },
  input: {
    marginBottom: 8,
  },
  errorText: {
    color: '#F44336',
    marginBottom: 12,
    marginLeft: 4,
  },
  saveButton: {
    marginTop: 8,
    borderRadius: 8,
  },
  saveButtonContent: {
    paddingVertical: 6,
  },
  helpText: {
    textAlign: 'center',
    color: '#9E9E9E',
    marginTop: 4,
  },
  snackbar: {
    backgroundColor: '#4CAF50',
  },
});
