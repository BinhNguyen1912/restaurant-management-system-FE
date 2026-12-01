'use client';

import { useMemo, useState } from 'react';
import { endOfDay, startOfDay } from 'date-fns';
import { Search } from 'lucide-react';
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
import { useListTableNode } from '@/app/queries/useTableNode';
import { getApiErrorMessage } from '@/lib/api-error';
import { SkeletonRows } from '@/components/ui/skeleton';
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

const ALL_TABLES = 'ALL';

const toDateInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** `HH:mm` → số phút từ nửa đêm; chuỗi rỗng/không hợp lệ ⇒ null (coi như không lọc) */
const minutesOf = (value: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
};

/**
 * Khung giờ khách tới, hiểu theo giờ **máy lễ tân**.
 *
 * BE so sánh `reservationTime` với mốc tuyệt đối, nên phải dựng mốc từ đúng ngày đang xem chứ không
 * phải hôm nay: đổi sang ngày mai rồi lọc "18:00–20:00" mà vẫn dùng mốc hôm nay thì danh sách rỗng.
 * `from` lớn hơn `to` là bộ lọc vô nghĩa — trả null để caller báo lỗi thay vì lặng lẽ trả rỗng.
 */
const timeRange = (date: string, from: string, to: string) => {
  const fromMinutes = minutesOf(from);
  const toMinutes = minutesOf(to);
  if (fromMinutes === null && toMinutes === null) return {};
  if (fromMinutes !== null && toMinutes !== null && fromMinutes >= toMinutes) return null;

  const dayStart = startOfDay(new Date(`${date}T00:00:00`));
  const at = (minutes: number) => new Date(dayStart.getTime() + minutes * 60_000).toISOString();
  return {
    ...(fromMinutes !== null ? { fromDate: at(fromMinutes) } : {}),
    ...(toMinutes !== null ? { toDate: at(toMinutes) } : {}),
  };
};

/**
 * Khoảng thời gian của một ngày theo giờ **máy lễ tân**, không phải UTC.
 *
 * BE hiểu `date=YYYY-MM-DD` là nửa đêm UTC; ở UTC+7 nó thành 07:00 hôm nay → 07:00 hôm sau, tức là
 * danh sách lẫn cả lượt sáng hôm sau và mất lượt sáng hôm nay. Gửi `fromDate`/`toDate` theo giờ địa
 * phương thì khung ngày đúng bằng cái người dùng nhìn thấy trên lịch.
 */
const dayRange = (value: string) => {
  const day = startOfDay(new Date(`${value}T00:00:00`));
  return { fromDate: day.toISOString(), toDate: endOfDay(day).toISOString() };
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

const formatMoney = (value: number) => `${value.toLocaleString('vi-VN')} đ`;

export default function ReservationBoard() {
  const { t } = useI18n();
  const [date, setDate] = useState(() => toDateInputValue(new Date()));
  const [status, setStatus] = useState<ReservationStatusType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [tableNodeId, setTableNodeId] = useState<string>(ALL_TABLES);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const { data: profileData } = useMeProfile();
  const profile = profileData?.payload as
    | { branch?: { id: number } | null }
    | undefined;
  const branchId = profile?.branch?.id;

  /**
   * Danh sách bàn cho ô lọc. BE tự giới hạn theo chi nhánh của người đang đăng nhập
   * (`TableNodeService.getList` → `resolveBranchScope`), nên FE không lọc lại — lọc lần nữa theo
   * `branchId` của hồ sơ là hai nguồn sự thật cho cùng một phạm vi.
   */
  const tablesQuery = useListTableNode({ limit: 200, page: 1 });
  const tables = tablesQuery.data?.payload?.data ?? [];
  const tableOptions = useMemo(
    () =>
      [...tables]
        .filter((node) => node.type === 'TABLE' || node.type === 'ROUND')
        .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [tables],
  );

  const range = timeRange(date, from, to);
  const rangeInvalid = range === null;
  const trimmedSearch = search.trim();

  const query = useMemo(
    () => ({
      ...dayRange(date),
      ...(rangeInvalid ? {} : range ?? {}),
      ...(status === 'ALL' ? {} : { status }),
      ...(tableNodeId === ALL_TABLES ? {} : { tableNodeId: Number(tableNodeId) }),
      ...(trimmedSearch ? { search: trimmedSearch } : {}),
      ...(branchId ? { branchId } : {}),
      // một ngày của một quán: lấy hết trong một lần, đừng bắt lễ tân bấm "trang sau"
      limit: 200,
      page: 1,
    }),
    [date, rangeInvalid, range, status, tableNodeId, trimmedSearch, branchId],
  );

  // Bộ lọc giờ sai (từ ≥ đến) thì KHÔNG gọi BE: gửi lên vẫn ra danh sách rỗng và lễ tân tưởng
  // "hôm nay không có khách". Giữ dữ liệu cũ, báo lỗi ngay tại chỗ.
  const listQuery = useListReservationStaff(query, { enabled: !rangeInvalid });
  const rows = listQuery.data?.payload?.data ?? [];
  const transition = useReservationTransitionMutation();

  const dirty =
    Boolean(trimmedSearch) ||
    status !== 'ALL' ||
    tableNodeId !== ALL_TABLES ||
    Boolean(from) ||
    Boolean(to);

  const resetFilters = () => {
    setSearch('');
    setStatus('ALL');
    setTableNodeId(ALL_TABLES);
    setFrom('');
    setTo('');
  };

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
          <label className="text-sm font-medium" htmlFor="reservation-from">
            {t('Từ giờ')}
          </label>
          <Input
            id="reservation-from"
            type="time"
            value={from}
            className="w-32"
            aria-invalid={rangeInvalid}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="reservation-to">
            {t('Đến giờ')}
          </label>
          <Input
            id="reservation-to"
            type="time"
            value={to}
            className="w-32"
            aria-invalid={rangeInvalid}
            onChange={(event) => setTo(event.target.value)}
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
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="reservation-table">
            {t('Bàn')}
          </label>
          <Select value={tableNodeId} onValueChange={setTableNodeId}>
            <SelectTrigger id="reservation-table" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_TABLES}>{t('Tất cả bàn')}</SelectItem>
              {tableOptions.map((node) => (
                <SelectItem key={node.id} value={String(node.id)}>
                  {node.area?.name ? `${node.name} · ${node.area.name}` : node.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[16rem] flex-1 space-y-1">
          <label className="text-sm font-medium" htmlFor="reservation-search">
            {t('Khách')}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="reservation-search"
              value={search}
              className="pl-9"
              placeholder={t('Tìm theo tên hoặc số điện thoại')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
        <Button variant="outline" onClick={resetFilters} disabled={!dirty}>
          {t('Xoá lọc')}
        </Button>
        <div className="ml-auto text-sm text-muted-foreground">
          {t('{count} lượt', { count: listQuery.data?.payload?.total ?? rows.length })}
        </div>
      </div>

      {rangeInvalid && (
        <p className="text-sm font-medium text-rose-600" role="alert">
          {t('Giờ bắt đầu phải trước giờ kết thúc')}
        </p>
      )}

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
            {listQuery.isLoading && <SkeletonRows columns={6} label={t('Đang tải danh sách đặt bàn…')} />}
            {!listQuery.isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                  {/* câu khác nhau để lễ tân biết "ngày này không có khách" ≠ "bộ lọc không khớp" */}
                  {dirty
                    ? t('Không có lượt đặt bàn nào khớp bộ lọc')
                    : t('Không có lượt đặt bàn nào trong ngày này')}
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
