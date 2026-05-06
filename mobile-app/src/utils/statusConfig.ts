import { LGColors } from '@/theme/liquidGlass';
import type { PaymentStatus, OrderStatus } from '@/types/order';

export interface StatusConfig {
  color: string;
  label: string;
  bg: string;
}

export const paymentStatusOptions: { value: PaymentStatus; label: string }[] = [
  { value: 'unpaid', label: '未支付' },
  { value: 'paid', label: '已支付' },
  { value: 'partial', label: '部分支付' },
  { value: 'refunded', label: '退款' },
];

export const paymentStatusDialogOptions: { value: PaymentStatus; label: string }[] = [
  { value: 'unpaid', label: '未支付' },
  { value: 'paid', label: '已支付' },
  { value: 'partial', label: '部分支付' },
];

export const orderStatusOptions: { value: OrderStatus; label: string }[] = [
  { value: 'confirmed', label: '确认' },
  { value: 'shipped', label: '发货' },
  { value: 'completed', label: '完成' },
  { value: 'cancelled', label: '取消' },
];

export const orderStatusDialogOptions: { value: OrderStatus; label: string }[] = [
  { value: 'confirmed', label: '确认' },
  { value: 'shipped', label: '发货' },
  { value: 'completed', label: '完成' },
];

export const paymentStatusConfig: Record<PaymentStatus, StatusConfig> = {
  unpaid: { color: LGColors.primary, label: '未支付', bg: LGColors.chipPrimary },
  paid: { color: LGColors.success, label: '已支付', bg: LGColors.successLight },
  partial: { color: LGColors.warning, label: '部分支付', bg: LGColors.warningLight },
  refunded: { color: LGColors.error, label: '退款', bg: LGColors.errorLight },
  cancelled: { color: LGColors.textMuted, label: '已取消', bg: LGColors.bgSurface },
};

export const orderStatusConfig: Record<OrderStatus, StatusConfig> = {
  confirmed: { color: LGColors.primary, label: '确认', bg: LGColors.chipPrimary },
  shipped: { color: LGColors.warning, label: '发货', bg: LGColors.warningLight },
  completed: { color: LGColors.success, label: '完成', bg: LGColors.successLight },
  cancelled: { color: LGColors.error, label: '取消', bg: LGColors.errorLight },
};

export function getPaymentStatusConfig(status: string | undefined): StatusConfig {
  if (status && status in paymentStatusConfig) {
    return paymentStatusConfig[status as PaymentStatus];
  }
  return { color: LGColors.textMuted, label: status || '未知', bg: LGColors.bgSurface };
}

export function getOrderStatusConfig(status: string | undefined): StatusConfig {
  if (status && status in orderStatusConfig) {
    return orderStatusConfig[status as OrderStatus];
  }
  return { color: LGColors.textMuted, label: status || '未知', bg: LGColors.bgSurface };
}
