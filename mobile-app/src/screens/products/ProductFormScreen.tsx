import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Appbar,
  Snackbar,
  Divider,
  ActivityIndicator,
  Icon,
} from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { ProductsStackParamList } from '@/navigation/types';
import { createProduct, updateProduct, generateStyleNo, getProductById } from '@/api/index';
import type { CreateProductPayload } from '@/api/index';
import { LGColors, LGRadius, LGShadows, LGSpacing } from '@/theme/liquidGlass';

type ProductFormNavigationProp = NativeStackNavigationProp<ProductsStackParamList, 'ProductForm'>;
type ProductFormRouteProp = RouteProp<ProductsStackParamList, 'ProductForm'>;

const FABRIC_LABELS = ['面料1', '面料2', '面料3', '面料4', '面料5'];

const SECTION_ICONS: Record<string, string> = {
  '基本信息': 'information-outline',
  '价格与库存': 'tag-outline',
  '面料信息': 'palette-outline',
  '其他信息': 'dots-horizontal-circle-outline',
};

const SECTION_COLORS: Record<string, string> = {
  '基本信息': LGColors.primary,
  '价格与库存': LGColors.secondary,
  '面料信息': LGColors.accent,
  '其他信息': LGColors.success,
};

const CATEGORY_GROUPS = [
  { label: '上装', items: ['T恤', '长袖', '衬衫/罩衫', '针织', '毛衣', '卫衣/帽衫', '打底衫', '吊带'] },
  { label: '裤装', items: ['牛仔裤', '休闲裤', '阔腿裤', '打底裤', '短裤', '西裤',] },
  { label: '外套', items: ['羽绒服', '棉服','皮衣', '夹克', '牛仔外套', '西装', '风衣', '大衣', '防晒衣'] },
  { label: '裙装', items: ['连衣裙', '半身裙', '短裙', '长裙', 'A字裙'] },
  { label: '其他', items: ['套装', '两件套', '包包', '帆布包', '围巾', '袜子', '首饰'] },
];

const COLOR_OPTIONS = [
  '黑', '白', '灰', '红', '黄', '蓝','藏青',
  '棕', '杏色', '米色', '绿色', '粉色', '紫色',
  '卡其', '酒红', '深蓝', '深灰', '浅灰',
];

const SIZE_OPTIONS = ['均码',  'XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SUPPLIER_OPTIONS = ['批发店铺', '批发微信', '淘宝', '一手APP', '阿里巴巴', '合伙人'];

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
    size: '均码',
    supplier: '批发微信',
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
  const [showCustomCategory, setShowCustomCategory] = useState(false);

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

  const stripPercent = (value: string) => value.replace(/%/g, '');

  const filterRatioInput = (value: string) => {
    const filtered = stripPercent(value).replace(/[^0-9.]/g, '');
    const firstDot = filtered.indexOf('.');
    return firstDot === -1
      ? filtered
      : filtered.slice(0, firstDot + 1) + filtered.slice(firstDot + 1).replace(/\./g, '');
  };

  const parseRatioValue = (value: string) => {
    const cleaned = stripPercent(value).trim();
    return cleaned === '' ? NaN : Number(cleaned);
  };

  const updateField = (field: keyof CreateProductPayload, value: any) => {
    const isRatioField = field.startsWith('fabric') && field.endsWith('_ratio');
    const nextValue = isRatioField ? filterRatioInput(String(value)) : value;
    setForm(prev => ({ ...prev, [field]: nextValue }));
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

    for (let i = 1; i <= 5; i++) {
      const nameVal = String((form as any)[`fabric${i}`] ?? '').trim();
      const ratioRaw = stripPercent(String((form as any)[`fabric${i}_ratio`] ?? '')).trim();
      if (nameVal && !ratioRaw) {
        newErrors[`fabric${i}_ratio`] = `请填写${FABRIC_LABELS[i - 1]}的配比`;
      } else if (!nameVal && ratioRaw) {
        newErrors[`fabric${i}`] = `请填写${FABRIC_LABELS[i - 1]}的名称`;
      }
    }

    const filledValues = [1, 2, 3, 4, 5]
      .map(i => parseRatioValue(String((form as any)[`fabric${i}_ratio`] ?? '')))
      .filter(value => !isNaN(value));

    if (filledValues.length > 0) {
      const hasInvalid = filledValues.some(value => value <= 0);
      if (hasInvalid) {
        newErrors.fabric1 = '面料比例请输入正数';
      } else {
        const sum = Number(filledValues.reduce((sumValue, value) => sumValue + value, 0).toFixed(2));
        if (sum !== 100) {
          newErrors.fabric1 = `面料比例总和须为100%，当前为${sum}%`;
        }
      }
    }

    setErrors(newErrors);
    const firstError = Object.values(newErrors)[0];
    if (firstError) {
      setSnackbarMsg(firstError);
    }
    return Object.keys(newErrors).length === 0;
  };

  const appendPercentToForm = () => {
    const fabricRatioKeys = ['fabric1_ratio', 'fabric2_ratio', 'fabric3_ratio', 'fabric4_ratio', 'fabric5_ratio'] as const;
    const updates: Partial<CreateProductPayload> = {};
    fabricRatioKeys.forEach(key => {
      const raw = stripPercent(String(form[key] ?? '')).trim();
      if (raw !== '' && !String(form[key] ?? '').includes('%')) {
        updates[key] = `${raw}%` as any;
      }
    });
    if (Object.keys(updates).length > 0) {
      setForm(prev => ({ ...prev, ...updates }));
      return { ...form, ...updates };
    }
    return form;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const submittedForm = appendPercentToForm();
    setSubmitting(true);
    try {
      if (isEdit && productId) {
        await updateProduct(productId, submittedForm);
        setSnackbarMsg('商品更新成功');
      } else {
        await createProduct(submittedForm);
        setSnackbarMsg('商品新增成功');
      }
      setTimeout(() => navigation.goBack(), 10);
    } catch (err: any) {
      setSnackbarMsg(err.message || (isEdit ? '更新失败' : '新增失败'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderSectionTitle = (title: string) => {
    const color = SECTION_COLORS[title] || LGColors.primary;
    const icon = SECTION_ICONS[title] || 'circle';
    return (
      <View style={styles.sectionTitleRow}>
        <Icon source={icon} size={18} color={color} />
        <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
      </View>
    );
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
      isNarrowMargin?: boolean;
    } = {}
  ) => {
    const { placeholder, keyboardType = 'default', multiline = false, required = false, editable = true, isNarrowMargin = false } = options;
    return (
      <View style={[styles.inputGroup, isNarrowMargin ? styles.inputGroup2 : {}]}>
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
          contentStyle={[styles.inputContent, ['purchase_price', 'sale_price', 'stock_quantity'].includes(field) && { fontWeight: '800' }]}
          outlineStyle={styles.inputOutline}
          style={styles.input}
          outlineColor={editable ? LGColors.border : LGColors.borderSubtle}
          activeOutlineColor={LGColors.primary}
          textColor={LGColors.textPrimary}
          placeholderTextColor={LGColors.textMuted}
          theme={editable ? undefined : { colors: { onSurfaceVariant: LGColors.textMuted } }}
        />
        {errors[field] ? (
          <View style={styles.errorRow}>
            <Icon source="alert-circle-outline" size={13} color={LGColors.error} />
            <Text style={styles.errorText}>{errors[field]}</Text>
          </View>
        ) : null}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={LGColors.primary} />
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  const renderCategoryPicker = () => {
    const hasValue = !!form.category?.trim();

    return (
      <View style={[styles.categoryPicker, { marginTop: -1 }]}>
        <View style={styles.categoryLabelRow}>
          <Text style={[styles.label, { marginBottom: 0 }]}>类别</Text>
          {hasValue && (
            <View style={styles.categorySelectedBadge}>
              <Text style={styles.categorySelectedText}>{form.category}</Text>
              <Pressable
                onPress={() => updateField('category', '')}
                hitSlop={6}
                style={styles.categoryClearBtn}
              >
                <Icon source="close-circle" size={16} color={LGColors.primary} />
              </Pressable>
            </View>
          )}
        </View>

        {CATEGORY_GROUPS.map(group => (
          <View key={group.label} style={styles.quickSelectGroup}>
            <Text style={styles.quickSelectGroupLabel}>{group.label}</Text>
            <View style={styles.quickSelectChips}>
              {group.items.map(item => {
                const selected = form.category === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => updateField('category', item)}
                    style={[
                      styles.quickSelectChip,
                      selected && styles.quickSelectChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickSelectChipText,
                        selected && styles.quickSelectChipTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        {showCustomCategory ? (
          <View style={styles.customCategoryRow}>
            <TextInput
              mode="outlined"
              placeholder="输入自定义类别"
              value={form.category}
              onChangeText={v => updateField('category', v)}
              dense
              style={styles.customCategoryInput}
              contentStyle={styles.customCategoryContent}
              outlineStyle={styles.customCategoryOutline}
              outlineColor={LGColors.border}
              activeOutlineColor={LGColors.primary}
              textColor={LGColors.textPrimary}
              placeholderTextColor={LGColors.textMuted}
            />
          </View>
        ) : (
          <Pressable
            onPress={() => setShowCustomCategory(true)}
            style={styles.customCategoryToggle}
          >
            <Icon source="pencil-outline" size={14} color={LGColors.textMuted} />
            <Text style={styles.customCategoryToggleText}>手动输入类别</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderQuickChips = (
    options: string[],
    field: keyof CreateProductPayload,
  ) => {
    return (
      <View style={styles.colorChipsContainer}>
        {options.map(item => {
          const selected = form[field] === item;
          return (
            <Pressable
              key={item}
              onPress={() => updateField(field, item)}
              style={[
                styles.colorChip,
                selected && styles.colorChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.colorChipText,
                  selected && styles.colorChipTextSelected,
                ]}
                numberOfLines={1}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  };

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
            {renderSectionTitle('基本信息')}
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                {renderInput('style_no', '款号', { placeholder: '自动生成', required: true })}
              </View>
              <View style={{ flex: 1.5 }}>
                {renderInput('barcode', '条码', { placeholder: '自动生成', editable: false })}
              </View>
            </View>
            {renderInput('name', '商品名称', { placeholder: '请输入商品名称', required: true })}
            {renderCategoryPicker()}
            {renderInput('color', '颜色', { placeholder: '请输入颜色' })}
            {renderQuickChips(COLOR_OPTIONS, 'color')}
            {renderInput('size', '尺码', { placeholder: '请输入尺码' })}
            {renderQuickChips(SIZE_OPTIONS, 'size')}
            {renderInput('supplier', '供应商', { placeholder: '请输入供应商' })}
            {renderQuickChips(SUPPLIER_OPTIONS, 'supplier')}
          </View>

          <View style={styles.section}>
            {renderSectionTitle('价格与库存')}
            {renderInput('purchase_price', '进货价', { placeholder: '0.00', keyboardType: 'decimal-pad' })}
            {renderInput('sale_price', '销售价', { placeholder: '0.00', keyboardType: 'decimal-pad', required: true })}
            {!isEdit && renderInput('stock_quantity', '初始库存', { placeholder: '1', keyboardType: 'numeric' })}
          </View>

          <View style={styles.section}>
            {renderSectionTitle('面料信息')}
            {[1, 2, 3, 4, 5].map(i => (
              <View key={i} style={styles.fabricRow}>
                <View style={styles.fabricNameWrapper}>
                  {renderInput(`fabric${i}` as keyof CreateProductPayload, FABRIC_LABELS[i - 1], { placeholder: '面料名称', isNarrowMargin: true })}
                </View>
                <View style={styles.fabricRatioWrapper}>
                  {renderInput(`fabric${i}_ratio` as keyof CreateProductPayload, '比例', { placeholder: '如: 60', isNarrowMargin: true })}
                </View>
              </View>
            ))}

            {(() => {
              const ratioKeys = ['fabric1_ratio', 'fabric2_ratio', 'fabric3_ratio', 'fabric4_ratio', 'fabric5_ratio'] as const;
              const parsedValues = ratioKeys
                .map(key => parseRatioValue(String(form[key] ?? '')))
                .filter(v => !isNaN(v));
              if (parsedValues.length === 0) return null;
              const sum = Number(parsedValues.reduce((s, v) => s + v, 0).toFixed(2));
              const sumValid = sum === 100;

              return (
                <View style={styles.ratioSummaryContainer}>
                  <View style={styles.ratioSummaryRow}>
                    <Text style={styles.ratioSummaryLabel}>比例合计</Text>
                    <Text style={[styles.ratioSummaryValue, sumValid ? styles.ratioSummaryValid : styles.ratioSummaryInvalid]}>
                      {sum}%
                    </Text>
                    {sumValid && <Icon source="check-circle" size={16} color={LGColors.success} />}
                    {!sumValid && <Icon source="alert-circle" size={16} color={LGColors.error} />}
                  </View>
                  {sum !== 100 && (
                    <Text style={styles.ratioSummaryHint}>
                      差值 {sum > 100 ? `+${(sum - 100).toFixed(0)}` : (100 - sum).toFixed(0)}%，请调整至总和为100%
                    </Text>
                  )}
                </View>
              );
            })()}

          </View>

          <View style={styles.section}>
            {renderSectionTitle('其他信息')}
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                {renderInput('grade', '等级', { placeholder: '合格品' })}
              </View>
              <View style={{ flex: 1 }}>
                {renderInput('origin', '产地', { placeholder: '中国' })}
              </View>
            </View>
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
              buttonColor={LGColors.primary}
              textColor={LGColors.textOnPrimary}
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
    gap: LGSpacing.md,
  },
  loadingText: {
    fontSize: 14,
    color: LGColors.textMuted,
    fontWeight: '500',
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
    padding: LGSpacing.lg,
    paddingBottom: 40,
  },
  section: {
    backgroundColor: LGColors.bgCardSolid,
    borderRadius: LGRadius.lg,
    paddingVertical: LGSpacing.md,
    paddingBottom: 4,
    paddingHorizontal: LGSpacing.lg,
    marginBottom: LGSpacing.md,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    ...LGShadows.card,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: LGSpacing.md,
    marginTop: LGSpacing.xs,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  inputGroup: {
    marginBottom: LGSpacing.md,
  },
  inputGroup2: {
    marginBottom: 2,
  },
  categoryPicker: {
    marginBottom: LGSpacing.md,
  },
  colorChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: -23,
    paddingVertical: 16,
  },
  colorChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.bgSurface,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
  },
  colorChipSelected: {
    backgroundColor: LGColors.chipPrimary,
    borderColor: LGColors.primary,
  },
  colorChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: LGColors.textSecondary,
  },
  colorChipTextSelected: {
    color: LGColors.primary,
    fontWeight: '700',
  },
  categoryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 0,
    minHeight: 29,
    gap: 10,
  },
  categorySelectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: LGColors.chipPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: LGRadius.pill,
    borderWidth: 1,
    borderColor: LGColors.primary,
  },
  categorySelectedText: {
    fontSize: 13,
    fontWeight: '700',
    color: LGColors.primary,
  },
  categoryClearBtn: {
    marginLeft: 2,
  },
  customCategoryToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  customCategoryToggleText: {
    fontSize: 12,
    color: LGColors.textMuted,
    fontWeight: '500',
  },
  customCategoryRow: {
    marginTop: 4,
  },
  customCategoryInput: {
    backgroundColor: LGColors.bgCardSolid,
    fontSize: 14,
  },
  customCategoryContent: {
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: 12,
  },
  customCategoryOutline: {
    borderRadius: LGRadius.md,
  },
  quickSelectGroup: {
    marginBottom: LGSpacing.sm,
  },
  quickSelectGroupLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: LGColors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 6,
    marginStart: 10,
  },
  quickSelectChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  quickSelectChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.bgSurface,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
  },
  quickSelectChipSelected: {
    backgroundColor: LGColors.chipPrimary,
    borderColor: LGColors.primary,
  },
  quickSelectChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: LGColors.textSecondary,
  },
  quickSelectChipTextSelected: {
    color: LGColors.primary,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    color: LGColors.textSecondary,
    marginBottom: 6,
    marginStart: 10,
    fontWeight: '700',
  },
  required: {
    color: LGColors.error,
  },
  input: {
    backgroundColor: LGColors.bgCardSolid,
    fontSize: 14,
    height: 1,
  },
  inputContent: {
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: 12,
  },
  inputOutline: {
    borderRadius: LGRadius.md,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginStart: 4,
  },
  errorText: {
    fontSize: 12,
    color: LGColors.error,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    gap: LGSpacing.sm,
  },
  fabricRow: {
    flexDirection: 'row',
    gap: LGSpacing.sm,
    marginBottom: LGSpacing.xs,
  },
  fabricNameWrapper: {
    flex: 2.5,
  },
  fabricRatioWrapper: {
    flex: 1,
  },
  submitContainer: {
    marginTop: LGSpacing.sm,
    marginBottom: LGSpacing.xxl,
  },
  submitButton: {
    borderRadius: LGRadius.pill,
    ...LGShadows.elevated,
  },
  submitButtonContent: {
    height: 52,
  },
  submitButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  ratioSummaryContainer: {
    marginTop: LGSpacing.xs,
    marginBottom: LGSpacing.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: LGColors.bgSurface,
    borderRadius: LGRadius.md,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
  },
  ratioSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratioSummaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: LGColors.textSecondary,
  },
  ratioSummaryValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  ratioSummaryValid: {
    color: LGColors.success,
  },
  ratioSummaryInvalid: {
    color: LGColors.error,
  },
  ratioSummaryHint: {
    fontSize: 11,
    color: LGColors.textMuted,
    marginTop: 4,
  },
  snackbar: {
    backgroundColor: LGColors.textPrimary,
  },
});