'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import {
  Eye,
  PackageCheck,
  Pencil,
  Plus,
  Send,
  XCircle,
  Lock,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  PURCHASE_ORDER_STATUSES,
  PurchaseOrderStatusType,
  PurchaseOrderType,
} from '@/apiRequest/purchaseOrder';
import {
  useCancelPurchaseOrder,
  useClosePurchaseOrder,
  useConfirmPurchaseOrder,
  useGetPurchaseOrders,
} from '@/app/queries/usePurchaseOrder';
import OrderDetailDialog from '@/app/manage/purchase-orders/order-detail-dialog';
import OrderFormDialog from '@/app/manage/purchase-orders/order-form-dialog';
import ReceiveDialog from '@/app/manage/purchase-orders/receive-dialog';
import {
  PURCHASE_ORDER_STATUS_LABEL_KEY,
  canReceive,
  statusVariant,
} from '@/app/manage/purchase-orders/status';
import { SkeletonRows } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/utils';

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('vi-VN') : '—';

/**
 * Đơn mua hàng (vé #08, F2 đợt 2).
 *
 * Bảng này là chỗ trả lời "đơn nào còn chờ hàng": dòng nào còn `remainingQty > 0` thì trên bảng vẫn
 * hiện số đã nhận / chưa nhận, chứ không gộp thành một ô trạng thái mờ nghĩa.
 *
 * Hai đường kết thúc sớm tách hẳn nhau vì hậu quả khác nhau: **huỷ** chỉ khi chưa nhận được gì (không
 * có hàng trong kho, không có gì để giải trình), còn **đóng phần còn lại** dùng khi đã nhận một phần
 * và nhà cung cấp thôi giao — bắt buộc nêu lý do để kế toán giải trình chỗ thiếu.
 */
export default function PurchaseOrderScreen() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PurchaseOrderStatusType | ''>('');
  const { data, isLoading } = useGetPurchaseOrders({
    search: search.trim() || undefined,
    status: status || undefined,
    limit: 50,
  });

  const confirmOrder = useConfirmPurchaseOrder();
  const cancelOrder = useCancelPurchaseOrder();
  const closeOrder = useClosePurchaseOrder();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PurchaseOrderType | null>(null);
  const [receiving, setReceiving] = useState<PurchaseOrderType | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  /** hộp nhập lý do — dùng cho cả huỷ và đóng phần còn lại */
  const [reasonFor, setReasonFor] = useState<{
    kind: 'cancel' | 'close';
    order: PurchaseOrderType;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);

  const rows = data?.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (order: PurchaseOrderType) => {
    setEditing(order);
    setFormOpen(true);
  };

  const handleConfirm = async (order: PurchaseOrderType) => {
    try {
      await confirmOrder.mutateAsync(order.id);
      toast.success(
        t('Đã gửi đơn {code} cho nhà cung cấp', { code: order.code }),
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('Không xác nhận được đơn')));
    }
  };

  const submitReason = async () => {
    if (!reasonFor) return;
    if (reasonFor.kind === 'close' && reason.trim().length < 3) {
      toast.error(t('Đóng phần còn lại phải nêu lý do (ít nhất 3 ký tự)'));
      return;
    }
    setWorking(true);
    try {
      if (reasonFor.kind === 'cancel') {
        await cancelOrder.mutateAsync({
          id: reasonFor.order.id,
          reason: reason || undefined,
        });
        toast.success(t('Đã huỷ đơn {code}', { code: reasonFor.order.code }));
      } else {
        await closeOrder.mutateAsync({ id: reasonFor.order.id, reason });
        toast.success(
          t('Đã đóng phần còn lại của đơn {code}', {
            code: reasonFor.order.code,
          }),
        );
      }
      setReasonFor(null);
      setReason('');
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('Không đổi được trạng thái đơn')),
      );
    } finally {
      setWorking(false);
    }
  };

  return (
    <Card data-testid="purchase-order-screen">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{t('Đơn mua hàng')}</CardTitle>
          <CardDescription>
            {t(
              'Đặt trước với nhà cung cấp và nhận về từng đợt. Nhận 2 trong 5 thì đơn còn 3; nhận đủ thì đơn đóng.',
            )}
          </CardDescription>
        </div>
        <Button onClick={openCreate} data-testid="po-create">
          <Plus className="mr-1 h-4 w-4" />
          {t('Tạo đơn mua')}
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('Tìm theo mã đơn, nhà cung cấp')}
            className="max-w-xs"
            data-testid="po-search"
          />
          <select
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value === ''
                  ? ''
                  : (event.target.value as PurchaseOrderStatusType),
              )
            }
            data-testid="po-status-filter"
          >
            <option value="">{t('Tất cả trạng thái')}</option>
            {PURCHASE_ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(PURCHASE_ORDER_STATUS_LABEL_KEY[value])}
              </option>
            ))}
          </select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Mã đơn')}</TableHead>
              <TableHead>{t('Nhà cung cấp')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Dự kiến')}</TableHead>
              <TableHead className="text-right">{t('Đặt')}</TableHead>
              <TableHead className="text-right">{t('Đã nhận')}</TableHead>
              <TableHead className="text-right">{t('Còn lại')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <SkeletonRows
                columns={8}
                label={t('Đang tải danh sách đơn mua…')}
              />
            )}
            {!isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground"
                >
                  {t(
                    'Chưa có đơn mua nào. Tạo đơn đầu tiên để đặt hàng với nhà cung cấp.',
                  )}
                </TableCell>
              </TableRow>
            )}
            {rows.map((order) => {
              const pendingLines = order.lines.filter(
                (line) => line.remainingQty > 0,
              );
              return (
                <TableRow key={order.id} data-testid={`po-row-${order.id}`}>
                  <TableCell className="font-mono text-xs">
                    {order.code}
                  </TableCell>
                  <TableCell className="font-medium">
                    {order.supplierName}
                    <p className="text-xs text-muted-foreground">
                      {order.supplierCode}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={statusVariant(order.status)}
                      data-testid={`po-status-${order.id}`}
                    >
                      {t(PURCHASE_ORDER_STATUS_LABEL_KEY[order.status])}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(order.expectedAt)}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(order.totalAmount)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(order.receivedAmount)}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    data-testid={`po-remaining-${order.id}`}
                  >
                    {pendingLines.length === 0
                      ? '—'
                      : pendingLines
                          .map((line) => `${line.remainingQty} ${line.unitId}`)
                          .join(', ')}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t('Chi tiết')}
                        onClick={() => setDetailId(order.id)}
                        data-testid={`po-detail-${order.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {canReceive(order.status) && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t('Nhận hàng')}
                          onClick={() => setReceiving(order)}
                          data-testid={`po-receive-${order.id}`}
                        >
                          <PackageCheck className="h-4 w-4" />
                        </Button>
                      )}
                      {order.status === 'DRAFT' && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t('Xác nhận đặt')}
                            onClick={() => handleConfirm(order)}
                            data-testid={`po-confirm-${order.id}`}
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t('Sửa')}
                            onClick={() => openEdit(order)}
                            data-testid={`po-edit-${order.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {order.status === 'PARTIALLY_RECEIVED' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t('Đóng phần còn lại')}
                          onClick={() => {
                            setReasonFor({ kind: 'close', order });
                            setReason('');
                          }}
                          data-testid={`po-close-${order.id}`}
                        >
                          <Lock className="h-4 w-4" />
                        </Button>
                      )}
                      {(order.status === 'DRAFT' ||
                        order.status === 'ORDERED') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t('Huỷ đơn')}
                          onClick={() => {
                            setReasonFor({ kind: 'cancel', order });
                            setReason('');
                          }}
                          data-testid={`po-cancel-${order.id}`}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>

      <OrderFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        order={editing}
      />
      <ReceiveDialog
        open={receiving !== null}
        onOpenChange={(open) => !open && setReceiving(null)}
        order={receiving}
      />
      <OrderDetailDialog
        open={detailId !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
        orderId={detailId}
      />

      <Dialog
        open={reasonFor !== null}
        onOpenChange={(open) => !open && setReasonFor(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reasonFor?.kind === 'close'
                ? t('Đóng phần còn lại')
                : t('Huỷ đơn')}
              {reasonFor ? ` — ${reasonFor.order.code}` : ''}
            </DialogTitle>
            <DialogDescription>
              {reasonFor?.kind === 'close'
                ? t(
                    'Phần đã nhận vẫn nằm trong kho và vẫn ghi công nợ; phần còn lại thôi đòi. Lý do bắt buộc để giải trình chỗ thiếu.',
                  )
                : t(
                    'Huỷ chỉ được khi đơn chưa nhận được gì. Đơn đã có hàng về thì dùng "đóng phần còn lại".',
                  )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-1">
            <Label htmlFor="po-reason">
              {reasonFor?.kind === 'close'
                ? t('Lý do đóng phần còn lại (bắt buộc)')
                : t('Lý do huỷ (không bắt buộc)')}
            </Label>
            <Textarea
              id="po-reason"
              data-testid="po-reason-input"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('VD: nhà cung cấp báo hết hàng')}
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReasonFor(null)}
              disabled={working}
            >
              {t('Quay lại')}
            </Button>
            <Button
              variant={reasonFor?.kind === 'close' ? 'default' : 'destructive'}
              onClick={submitReason}
              disabled={working}
              data-testid="po-reason-submit"
            >
              {working
                ? t('Đang xử lý…')
                : reasonFor?.kind === 'close'
                  ? t('Đóng đơn')
                  : t('Huỷ đơn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
