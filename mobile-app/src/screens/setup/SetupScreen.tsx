import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Snackbar,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useAppConfig } from '../../config/ConfigProvider';
import { isValidUrl, normalizeUrl } from '../../utils/barcode';
import type { RootStackParamList } from '../../navigation/types';
import { LGColors, LGRadius, LGTypography, LGShadows } from '@/theme/liquidGlass';
import LGIcon from '@/components/LGIcon';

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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heroSection}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoEmoji}>*</Text>
            </View>
            <View style={styles.decorDots}>
              <View style={[styles.dot, { backgroundColor: LGColors.primary }]} />
              <View style={[styles.dot, { backgroundColor: LGColors.secondary }]} />
              <View style={[styles.dot, { backgroundColor: LGColors.accent }]} />
            </View>
            <Text style={styles.title}>FASHION POS</Text>
            <Text style={styles.subtitle}>服装入库销售管理系统</Text>
            <Text style={styles.subtitleHint}>首次使用，请配置服务器地址</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardAccent} />
              <Text style={styles.cardTitle}>服务器配置</Text>
            </View>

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
              outlineColor={LGColors.borderSubtle}
              activeOutlineColor={LGColors.primary}
              textColor={LGColors.textPrimary}
              placeholderTextColor={LGColors.textMuted}
              left={<TextInput.Icon icon={() => <LGIcon name="web" size={22} color={LGColors.secondary} />} />}
              right={
                serverUrl ? (
                  <TextInput.Icon
                    icon={() => (
                      <LGIcon
                        name={isValidUrl(serverUrl) ? 'check-circle' : 'alert-circle'}
                        size={22}
                        color={isValidUrl(serverUrl) ? LGColors.success : LGColors.error}
                      />
                    )}
                  />
                ) : null
              }
            />

            {urlError ? (
              <Text style={styles.errorText}>{urlError}</Text>
            ) : null}

            <Button
              mode="contained"
              onPress={handleSave}
              disabled={!isFormValid}
              style={styles.saveButton}
              contentStyle={styles.saveButtonContent}
              loading={isSaving}
              icon="content-save"
              buttonColor={LGColors.primary}
              textColor="#FFFFFF"
            >
              {isSaving ? '保存中...' : '保存并继续'}
            </Button>
          </View>

          <Text style={styles.helpText}>
            提示：请输入后端服务器的完整地址，包含协议和端口号。
          </Text>
          <Text style={styles.helpText}>示例：http://172.16.1.166:16601</Text>
        </ScrollView>
      </KeyboardAvoidingView>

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
    backgroundColor: LGColors.bgBase,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: LGColors.iridescentPurple,
    borderWidth: 2,
    borderColor: LGColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoEmoji: {
    fontSize: 36,
    color: LGColors.primary,
    fontWeight: '900',
  },
  decorDots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
    color: LGColors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: LGColors.textSecondary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  subtitleHint: {
    fontSize: 13,
    color: LGColors.textMuted,
  },
  card: {
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    padding: 20,
    marginBottom: 24,
    ...LGShadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardAccent: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: LGColors.primary,
    marginRight: 10,
  },
  cardTitle: {
    ...LGTypography.headerSmall,
    fontWeight: '700',
  },
  input: {
    marginBottom: 8,
    backgroundColor: LGColors.bgInput,
  },
  errorText: {
    color: LGColors.error,
    marginBottom: 12,
    marginLeft: 4,
    fontSize: 12,
  },
  saveButton: {
    marginTop: 12,
    borderRadius: LGRadius.pill,
  },
  saveButtonContent: {
    paddingVertical: 6,
  },
  helpText: {
    textAlign: 'center',
    color: LGColors.textMuted,
    marginTop: 4,
    fontSize: 12,
  },
  snackbar: {
    backgroundColor: LGColors.success,
  },
});
