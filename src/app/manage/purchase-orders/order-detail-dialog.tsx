'use client';

import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  PURCHASE_ORDER_STATUS_LABEL_KEY,
  statusVariant,
} from '@/app/manage/purchase-orders/status';
import { useGetPurchaseOrder } from '@/app/queries/usePurchaseOrder';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { formatCurrency } from '@/lib/utils';

const formatDateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString('vi-VN') : '—';

/**
 * Chi tiết một đơn mua (vé #08): các dòng đặt bao nhiêu / đã nhận bao nhiêu / còn lại, và từng phiếu
 * nhập kho đã sinh ra từ đơn này. Đây là chỗ trả lời "hàng của đơn này đã vào kho chưa, ai nhận".
 */
export default function OrderDetailDialog({
  open,
  onOpenChange,
  orderId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: number | null;
}) {
  const { t } = useI18n();
  const { data: order } = useGetPurchaseOrder(open ? orderId : null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {order
              ? t('Chi tiết đơn {code}', { code: order.code })
              : t('Chi tiết đơn mua')}
          </DialogTitle>
          <DialogDescription>
            {order
              ? `${order.supplierCode} — ${order.supplierName} · ${t('dự kiến')} ${formatDateTime(order.expectedAt)}`
              : t('Đang tải…')}
          </DialogDescription>
        </DialogHeader>

        {!order && (
          <Loading
            className="grid gap-3"
            label={t('Đang tải chi tiết đơn mua…')}
          >
            <Skeleton width="45%" height={18} />
            <Skeleton height={96} radius={12} />
            <Skeleton height={160} radius={12} />
          </Loading>
        )}

        {order && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Badge variant={statusVariant(order.status)}>
                {t(PURCHASE_ORDER_STATUS_LABEL_KEY[order.status])}
              </Badge>
              <span className="text-muted-foreground">
                {t('Giá trị đặt')}:{' '}
                <span className="font-medium text-foreground">
                  {formatCurrency(order.totalAmount)}
                </span>
              </span>
              <span className="text-muted-foreground">
                {t('Đã nhận')}:{' '}
                <span className="font-medium text-foreground">
                  {formatCurrency(order.receivedAmount)}
                </span>
              </span>
              {order.createdByName && (
                <span className="text-muted-foreground">
                  {t('Người tạo')}: {order.createdByName}
                </span>
              )}
            </div>

            {order.note && (
              <p className="text-sm text-muted-foreground">{order.note}</p>
            )}
            {order.closedReason && (
              <p className="text-sm text-muted-foreground">
                {t('Lý do đóng/huỷ')}: {order.closedReason}
              </p>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Nguyên liệu')}</TableHead>
                  <TableHead className="text-right">{t('Đặt')}</TableHead>
                  <TableHead className="text-right">{t('Đã nhận')}</TableHead>
                  <TableHead className="text-right">{t('Còn lại')}</TableHead>
                  <TableHead className="text-right">{t('Đơn giá')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.lines.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">
                      {line.ingredientName}
                    </TableCell>
                    <TableCell className="text-right">
                      {line.orderedQty} {line.unitId}
                    </TableCell>
                    <TableCell className="text-right">
                      {line.receivedQty}
                    </TableCell>
                    <TableCell className="text-right">
                      {line.remainingQty}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(line.unitCost)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div>
              <p className="mb-2 text-sm font-medium">
                {t('Phiếu nhập đã sinh')}
              </p>
              {(order.receipts ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t('Chưa có phiếu nhập nào.')}
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('Thời điểm')}</TableHead>
                      <TableHead>{t('Nguyên liệu')}</TableHead>
                      <TableHead className="text-right">
                        {t('Số lượng')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('Đơn giá')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('Tồn sau nhận')}
                      </TableHead>
                      <TableHead>{t('Người nhận')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(order.receipts ?? []).map((receipt) => (
                      <TableRow key={receipt.id}>
                        <TableCell>
                          {formatDateTime(receipt.receivedAt)}
                        </TableCell>
                        <TableCell>{receipt.ingredientName}</TableCell>
                        <TableCell className="text-right">
                          {receipt.quantity}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(receipt.unitCost)}
                        </TableCell>
                        <TableCell className="text-right">
                          {receipt.stockAfter}
                        </TableCell>
                        <TableCell>{receipt.createdByName ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
