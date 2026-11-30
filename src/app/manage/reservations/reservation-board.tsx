'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'react-toastify';
import { useListReservationStaff, useReservationTransitionMutation } from '@/app/queries/useReservation';
import { useMeProfile } from '@/app/queries/useAccount';
import { getApiErrorMessage } from '@/lib/api-error';
import { useI18n } from '@/i18n/locale-provider';
import {
  ReservationActionType,
  ReservationStatusType,
} from '@/app/ValidationSchemas/reservation.schema';

/**
 * Nhãn trạng thái và màu của màn hình lễ tân.
 *
 * Màu trả lời đúng câu hỏi của người đứng quầy: "ai sắp tới, ai đang ngồi, ai không tới". Trạng thái
 * vẫn là nguồn sự thật duy nhất — màu chỉ là cách đọc nhanh nó.
 */
const statusLabels: Record<ReservationStatusType, string> = {
  PENDING: 'Chờ cọc',
  DEPOSITED: 'Đã cọc',
  CONFIRMED: 'Đã xác nhận',
  CHECKED_IN: 'Đang ngồi',
  COMPLETED: 'Đã xong',
  CANCELLED: 'Đã huỷ',
  NO_SHOW: 'Không tới',
};

/** viền trái của dòng: xanh lá = sắp tới, xanh dương = đang ngồi, đỏ = mất khách, xám = đã xong */
const statusTone: Record<ReservationStatusType, string> = {
  PENDING: 'border-l-4 border-l-amber-400',
  DEPOSITED: 'border-l-4 border-l-emerald-500',
  CONFIRMED: 'border-l-4 border-l-emerald-500',
  CHECKED_IN: 'border-l-4 border-l-sky-500',
  COMPLETED: 'border-l-4 border-l-slate-300',
  CANCELLED: 'border-l-4 border-l-rose-400',
  NO_SHOW: 'border-l-4 border-l-rose-600',
};

const actionLabels: Record<ReservationActionType, string> = {
  CONFIRM: 'Xác nhận',
  CHECK_IN: 'Vào bàn',
  NO_SHOW: 'Không tới',
  COMPLETE: 'Hoàn tất',
  CANCEL: 'Huỷ lượt',
};

/** hành động làm mất khách hoặc mất tiền thì tô đỏ, để không bấm nhầm cạnh nút thường */
const destructiveActions: ReservationActionType[] = ['NO_SHOW', 'CANCEL'];

const toDateInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * Khoảng thời gian của một ngày theo giờ **máy lễ tân**, không phải UTC.
 *
 * BE hiểu `date=YYYY-MM-DD` là nửa đêm UTC; ở UTC+7 nó thành 07:00 hôm nay → 07:00 hôm sau, tức là
 * danh sách lẫn cả lượt sáng hôm sau và mất lượt sáng hôm nay. Gửi `fromDate`/`toDate` theo giờ địa
 * phương thì khung ngày đúng bằng cái người dùng nhìn thấy trên lịch.
 */
const dayRange = (value: string) => {
  const from = new Date(`${value}T00:00:00`);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  to.setMilliseconds(-1);
  return { fromDate: from.toISOString(), toDate: to.toISOString() };
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

const formatMoney = (value: number) => `${value.toLocaleString('vi-VN')} đ`;

export default function ReservationBoard() {
  const { t } = useI18n();
  const [date, setDate] = useState(() => toDateInputValue(new Date()));
  const [status, setStatus] = useState<ReservationStatusType | 'ALL'>('ALL');

  const { data: profileData } = useMeProfile();
  const profile = profileData?.payload as
    | { branch?: { id: number } | null }
    | undefined;

  const query = useMemo(
    () => ({
      ...dayRange(date),
      ...(status === 'ALL' ? {} : { status }),
      ...(profile?.branch?.id ? { branchId: profile.branch.id } : {}),
      // một ngày của một quán: lấy hết trong một lần, đừng bắt lễ tân bấm "trang sau"
      limit: 200,
      page: 1,
    }),
    [date, status, profile?.branch?.id],
  );

  const listQuery = useListReservationStaff(query);
  const rows = listQuery.data?.payload?.data ?? [];
  const transition = useReservationTransitionMutation();

  const runAction = async (id: number, action: ReservationActionType) => {
    try {
      await transition.mutateAsync({ id, action });
      toast.success(t('Đã cập nhật lượt đặt bàn'));
    } catch (error) {
      // 409 = người khác vừa đổi trước; 400 = sai chiều. Cả hai đều nói rõ lý do bằng tiếng Việt.
      toast.error(getApiErrorMessage(error, t('Không đổi được trạng thái lượt đặt bàn')));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="reservation-date">
            {t('Ngày')}
          </label>
          <Input
            id="reservation-date"
            type="date"
            value={date}
            className="w-44"
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="reservation-status">
            {t('Trạng thái')}
          </label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as ReservationStatusType | 'ALL')}
          >
            <SelectTrigger id="reservation-status" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('Tất cả')}</SelectItem>
              {(Object.keys(statusLabels) as ReservationStatusType[]).map((value) => (
                <SelectItem key={value} value={value}>
                  {t(statusLabels[value])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto text-sm text-muted-foreground">
          {t('{count} lượt', { count: listQuery.data?.payload?.total ?? rows.length })}
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">{t('Giờ')}</TableHead>
              <TableHead>{t('Khách')}</TableHead>
              <TableHead>{t('Bàn')}</TableHead>
              <TableHead className="w-32">{t('Trạng thái')}</TableHead>
              <TableHead className="w-40">{t('Cọc')}</TableHead>
              <TableHead className="w-[22rem] text-right">{t('Hành động')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listQuery.isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                  {t('Đang tải danh sách đặt bàn')}
                </TableCell>
              </TableRow>
            )}
            {!listQuery.isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                  {t('Không có lượt đặt bàn nào trong ngày này')}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id} className={statusTone[row.status]}>
                <TableCell className="font-medium tabular-nums">
                  {formatTime(row.reservationTime)}
                </TableCell>
                <TableCell>
                  <div className="font-medium">{row.customerName}</div>
                  <div className="text-xs text-muted-foreground">
                    {row.customerPhone} · {t('{count} người', { count: row.guestCount })}
                  </div>
                </TableCell>
                <TableCell>
                  <div>{row.tableNode?.name ?? '—'}</div>
                  <div className="text-xs text-muted-foreground">
                    {row.tableNode?.area?.name ?? ''}
                  </div>
                </TableCell>
                <TableCell>{t(statusLabels[row.status])}</TableCell>
                <TableCell>
                  {row.depositAmount ? (
                    <span className="text-sm">
                      {formatMoney(row.depositAmount)}
                      <span className="ml-1 text-xs text-muted-foreground">
                        {row.depositKind === 'PREPAYMENT' ? t('trả trước') : t('bảo đảm')}
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">{t('không cọc')}</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    {row.allowedActions.map((action) => (
                      <Button
                        key={action}
                        size="sm"
                        variant={destructiveActions.includes(action) ? 'destructive' : 'outline'}
                        disabled={transition.isPending}
                        onClick={() => runAction(row.id, action)}
                      >
                        {t(actionLabels[action])}
                      </Button>
                    ))}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          'Chỉ hiện những nút hợp với trạng thái hiện tại. Bấm xong danh sách tự cập nhật — không cần tải lại trang.',
        )}
      </p>
    </div>
  );
}
