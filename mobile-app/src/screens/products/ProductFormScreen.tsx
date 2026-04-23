import React, { useState, useEffect, useCallback } from 'react';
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
  Appbar,
  Snackbar,
  Divider,
  ActivityIndicator,
} from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { ProductsStackParamList } from '@/navigation/types';
import { createProduct, updateProduct, generateStyleNo, getProductById } from '@/api/index';
import type { CreateProductPayload } from '@/api/index';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

type ProductFormNavigationProp = NativeStackNavigationProp<ProductsStackParamList, 'ProductForm'>;
type ProductFormRouteProp = RouteProp<ProductsStackParamList, 'ProductForm'>;

const FABRIC_LABELS = ['面料1', '面料2', '面料3', '面料4', '面料5'];

export default function ProductFormScreen() {
  const navigation = useNavigation<ProductFormNavigationProp>();
  const route = useRoute<ProductFormRouteProp>();
  const productId = route.params?.productId;
  const copyFromProductId = route.params?.copyFromProductId;
  const isEdit = !!productId;
  const isCopyMode = !isEdit && !!copyFromProductId;

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');

  const [form, setForm] = useState<CreateProductPayload>({
    name: '',
    style_no: '',
    barcode: '',
    category: '',
    color: '',
    size: '',
    supplier: '',
    purchase_price: 0,
    sale_price: 0,
    stock_quantity: 1,
    fabric1: '',
    fabric1_ratio: '',
    fabric2: '',
    fabric2_ratio: '',
    fabric3: '',
    fabric3_ratio: '',
    fabric4: '',
    fabric4_ratio: '',
    fabric5: '',
    fabric5_ratio: '',
    grade: '合格品',
    origin: '中国',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const buildFormFromProduct = useCallback((product: Awaited<ReturnType<typeof getProductById>>): CreateProductPayload => ({
    name: product.name || '',
    style_no: product.style_no || '',
    barcode: product.barcode || '',
    category: product.category || '',
    color: product.color || '',
    size: product.size || '',
    supplier: product.supplier || '',
    purchase_price: product.purchase_price || 0,
    sale_price: product.sale_price || 0,
    stock_quantity: product.stock_quantity || 0,
    fabric1: product.fabric1 || '',
    fabric1_ratio: product.fabric1_ratio || '',
    fabric2: product.fabric2 || '',
    fabric2_ratio: product.fabric2_ratio || '',
    fabric3: product.fabric3 || '',
    fabric3_ratio: product.fabric3_ratio || '',
    fabric4: product.fabric4 || '',
    fabric4_ratio: product.fabric4_ratio || '',
    fabric5: product.fabric5 || '',
    fabric5_ratio: product.fabric5_ratio || '',
    grade: product.grade || '合格品',
    origin: product.origin || '中国',
  }), []);

  const loadProduct = useCallback(async (targetProductId: number) => {
    setLoading(true);
    try {
      const product = await getProductById(targetProductId);
      setForm(buildFormFromProduct(product));
    } catch {
      setSnackbarMsg('加载商品信息失败');
    } finally {
      setLoading(false);
    }
  }, [buildFormFromProduct]);

  const initForm = useCallback(async () => {
    if (isEdit) {
      await loadProduct(productId);
    } else if (isCopyMode && copyFromProductId) {
      setLoading(true);
      try {
        const [product, styleNoResult] = await Promise.all([
          getProductById(copyFromProductId),
          generateStyleNo(),
        ]);
        setForm({
          ...buildFormFromProduct(product),
          style_no: styleNoResult.style_no,
          barcode: '',
          stock_quantity: 1,
        });
      } catch {
        setSnackbarMsg('复制商品失败，请重试');
      } finally {
        setLoading(false);
      }
    } else {
      try {
        const result = await generateStyleNo();
        setForm(prev => ({ ...prev, style_no: result.style_no }));
      } catch {
        setSnackbarMsg('生成款号失败，请手动输入');
      }
    }
  }, [isEdit, isCopyMode, copyFromProductId, productId, loadProduct, buildFormFromProduct]);

  useEffect(() => {
    initForm();
  }, [initForm]);

  const updateField = (field: keyof CreateProductPayload, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => { const next = { ...prev }; delete next[field]; return next; });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!form.style_no?.trim()) {
      newErrors.style_no = '请输入款号';
    }
    if (!form.name?.trim()) {
      newErrors.name = '请输入商品名称';
    }
    if ((form.sale_price ?? 0) < 0) {
      newErrors.sale_price = '销售价不能为负数';
    }
    if ((form.purchase_price ?? 0) < 0) {
      newErrors.purchase_price = '进货价不能为负数';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (isEdit && productId) {
        await updateProduct(productId, form);
        setSnackbarMsg('商品更新成功');
      } else {
        await createProduct(form);
        setSnackbarMsg('商品新增成功');
      }
      setTimeout(() => navigation.goBack(), 1000);
    } catch (err: any) {
      setSnackbarMsg(err.message || (isEdit ? '更新失败' : '新增失败'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderInput = (
    field: keyof CreateProductPayload,
    label: string,
    options: {
      placeholder?: string;
      keyboardType?: 'default' | 'numeric' | 'decimal-pad';
      multiline?: boolean;
      required?: boolean;
      editable?: boolean;
    } = {}
  ) => {
    const { placeholder, keyboardType = 'default', multiline = false, required = false, editable = true } = options;
    return (
      <View style={styles.inputGroup}>
        <Text style={styles.label}>
          {required && <Text style={styles.required}>* </Text>}
          {label}
        </Text>
        <TextInput
          mode="outlined"
          placeholder={placeholder}
          value={String(form[field] ?? '')}
          onChangeText={v => updateField(field, v)}
          keyboardType={keyboardType}
          multiline={multiline}
          dense
          editable={editable}
          error={!!errors[field]}
          contentStyle={styles.inputContent}
          outlineStyle={styles.inputOutline}
          style={[styles.input, { height: 20 }, !editable && styles.inputDisabled]}
          outlineColor={LGColors.border}
          activeOutlineColor={LGColors.primary}
          textColor={LGColors.textPrimary}
          placeholderTextColor={LGColors.textMuted}
        />
        {errors[field] ? <Text style={styles.errorText}>{errors[field]}</Text> : null}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={LGColors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title={isEdit ? '编辑商品' : (isCopyMode ? '复制商品' : '新增商品')} titleStyle={styles.appbarTitle} />
      </Appbar.Header>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>基本信息</Text>
            {renderInput('style_no', '款号', { placeholder: '自动生成', required: true })}
            {renderInput('name', '商品名称', { placeholder: '请输入商品名称', required: true })}
            {renderInput('barcode', '条码', { placeholder: '自动生成', editable: false })}
            {renderInput('category', '类别', { placeholder: '请输入类别' })}
            {renderInput('color', '颜色', { placeholder: '请输入颜色' })}
            {renderInput('size', '尺码', { placeholder: '请输入尺码' })}
            {renderInput('supplier', '供应商', { placeholder: '请输入供应商' })}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>价格与库存</Text>
            {renderInput('purchase_price', '进货价', { placeholder: '0.00', keyboardType: 'decimal-pad' })}
            {renderInput('sale_price', '销售价', { placeholder: '0.00', keyboardType: 'decimal-pad', required: true })}
            {!isEdit && renderInput('stock_quantity', '初始库存', { placeholder: '1', keyboardType: 'numeric' })}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>面料信息</Text>
            {[1, 2, 3, 4, 5].map(i => (
              <View key={i} style={styles.fabricRow}>
                <View style={styles.fabricNameWrapper}>
                  {renderInput(`fabric${i}` as keyof CreateProductPayload, FABRIC_LABELS[i - 1], { placeholder: '面料名称' })}
                </View>
                <View style={styles.fabricRatioWrapper}>
                  {renderInput(`fabric${i}_ratio` as keyof CreateProductPayload, '比例', { placeholder: '如: 60%' })}
                </View>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>其他信息</Text>
            {renderInput('grade', '等级', { placeholder: '合格品' })}
            {renderInput('origin', '产地', { placeholder: '中国' })}
          </View>

          <View style={styles.submitContainer}>
            <Button
              mode="contained"
              onPress={handleSubmit}
              loading={submitting}
              disabled={submitting}
              style={styles.submitButton}
              contentStyle={styles.submitButtonContent}
              labelStyle={styles.submitButtonLabel}
            >
              {isEdit ? '保存修改' : '确认新增'}
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar
        visible={!!snackbarMsg}
        onDismiss={() => setSnackbarMsg('')}
        duration={2500}
        style={styles.snackbar}
      >
        {snackbarMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LGColors.bgBase,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: LGColors.bgBase,
  },
  appbar: {
    backgroundColor: LGColors.bgCardSolid,
    ...LGShadows.tab,
  },
  appbarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: LGColors.textPrimary,
    letterSpacing: 0.5,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    backgroundColor: LGColors.bgCardSolid,
    borderRadius: LGRadius.lg,
    padding: 10,
    marginBottom: 16,
    ...LGShadows.card,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: LGColors.primary,
    marginBottom: 12,
    marginStart: 8,
    marginTop: 3,
    letterSpacing: 0.5,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    color: LGColors.textSecondary,
    marginBottom: 4,
    marginStart: 13,
    fontWeight: '600',
  },
  required: {
    color: LGColors.error,
  },
  input: {
    backgroundColor: LGColors.bgCardSolid,
    fontSize: 14,
  },
  inputContent: {
    height: 45,
    paddingVertical: 0,
    paddingHorizontal: 12,
  },
  inputOutline: {
    borderRadius: 12,
  },
  inputDisabled: {
    backgroundColor: LGColors.bgInput,
    color: LGColors.textMuted,
  },
  errorText: {
    fontSize: 11,
    color: LGColors.error,
    marginTop: 2,
  },
  fabricRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  fabricNameWrapper: {
    flex: 2,
  },
  fabricRatioWrapper: {
    flex: 1,
  },
  submitContainer: {
    marginTop: 8,
    marginBottom: 24,
  },
  submitButton: {
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.xxl,
  },
  submitButtonContent: {
    height: 48,
  },
  submitButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.textOnPrimary,
  },
  snackbar: {
    backgroundColor: LGColors.textPrimary,
  },
});