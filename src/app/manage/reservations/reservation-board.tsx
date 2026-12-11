'use client';

import { useMemo, useState } from 'react';
import { endOfDay, startOfDay } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarClock, CircleDashed, Search, Users } from 'lucide-react';
import { toast } from 'react-toastify';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePickerButton } from '@/components/date-range-preset-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SkeletonRows } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Gantt } from '@/components/reui/gantt/gantt';
import {
  GanttDatePicker,
  GanttNav,
  GanttNavNext,
  GanttNavPrev,
  GanttNavToday,
  GanttTitle,
  GanttToolbar,
} from '@/components/reui/gantt/gantt-nav';
import type {
  GanttEvent,
  GanttResource,
} from '@/components/reui/gantt/gantt-types';
import { GanttView } from '@/components/reui/gantt/gantt-view';

import {
  useListReservationStaff,
  useReservationTransitionMutation,
} from '@/app/queries/useReservation';
import { useMeProfile } from '@/app/queries/useAccount';
import { useListTableNode } from '@/app/queries/useTableNode';
import { getApiErrorMessage } from '@/lib/api-error';
import { useI18n } from '@/i18n/locale-provider';
import {
  ReservationActionType,
  ReservationStaffRowType,
  ReservationStatusType,
} from '@/app/ValidationSchemas/reservation.schema';

/**
 * Sơ đồ đặt bàn trong ngày (màn lễ tân).
 *
 * Vì sao là timeline chứ không phải bảng: câu hỏi thật của người đứng quầy là *"18h–20h còn bàn
 * nào trống"*, mà bảng chỉ trả lời được "hôm nay có ai". Trục thời gian đặt mỗi lượt đúng vào giờ
 * của nó, hàng là bàn, nên khoảng trống nhìn thấy ngay.
 *
 * Dữ liệu vẫn là **một ngày** — đúng bằng tham số BE đang nhận (`fromDate`/`toDate` của ngày đang
 * xem). Không mở rộng sang tuần/tháng: BE lọc theo khoảng ngày, mở rộng là phải đổi cách gọi và
 * mất luôn lớp bảo vệ "một ngày của một quán".
 *
 * Bảng danh sách vẫn giữ nguyên bên dưới: timeline trả lời "khi nào", bảng trả lời "ai" và là nơi
 * bấm hành động. Ẩn/hiện bằng một nút, mặc định hiện cả hai.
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

/**
 * Màu thanh trên timeline. Trả lời đúng câu hỏi của quầy: xanh lá = sắp tới, xanh dương = đang
 * ngồi, xám = đã xong, đỏ = mất khách. Dùng biến màu của theme để hợp cả light/dark.
 */
const statusBarColor: Record<ReservationStatusType, string> = {
  PENDING: 'var(--color-amber-500)',
  DEPOSITED: 'var(--color-emerald-500)',
  CONFIRMED: 'var(--color-emerald-500)',
  CHECKED_IN: 'var(--color-sky-500)',
  COMPLETED: 'var(--color-slate-400)',
  CANCELLED: 'var(--color-rose-400)',
  NO_SHOW: 'var(--color-rose-600)',
};

const statusBadgeVariant: Record<
  ReservationStatusType,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  PENDING: 'outline',
  DEPOSITED: 'default',
  CONFIRMED: 'default',
  CHECKED_IN: 'default',
  COMPLETED: 'secondary',
  CANCELLED: 'destructive',
  NO_SHOW: 'destructive',
};

const actionLabels: Record<ReservationActionType, string> = {
  CONFIRM: 'Xác nhận',
  CHECK_IN: 'Vào bàn',
  NO_SHOW: 'Không tới',
  COMPLETE: 'Hoàn tất',
  CANCEL: 'Huỷ lượt',
};

const destructiveActions: ReservationActionType[] = ['NO_SHOW', 'CANCEL'];

const ALL_TABLES = 'ALL';
const UNASSIGNED = 'UNASSIGNED';

/** Mỗi lượt chiếm bao lâu trên trục thời gian. BE không trả thời lượng nên đây là quy ước của quầy. */
const SLOT_MINUTES = 90;

const toDateInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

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
 * phải hôm nay. `from` lớn hơn `to` là bộ lọc vô nghĩa — trả null để caller báo lỗi thay vì lặng lẽ
 * trả rỗng.
 */
const timeRange = (date: string, from: string, to: string) => {
  const fromMinutes = minutesOf(from);
  const toMinutes = minutesOf(to);
  if (fromMinutes === null && toMinutes === null) return {};
  if (fromMinutes !== null && toMinutes !== null && fromMinutes >= toMinutes)
    return null;

  const dayStart = startOfDay(new Date(`${date}T00:00:00`));
  const at = (minutes: number) =>
    new Date(dayStart.getTime() + minutes * 60_000).toISOString();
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
  new Date(iso).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

const formatMoney = (value: number) => `${value.toLocaleString('vi-VN')} đ`;

/** Nhãn i18n tiếng Việt cho timeline — mặc định của REUI là tiếng Anh. */
const GANTT_I18N = {
  labels: {
    today: 'Hôm nay',
    previous: 'Ngày trước',
    next: 'Ngày sau',
    events: (count: number) => `${count} lượt`,
    event: 'lượt',
    loading: 'Đang tải lượt đặt bàn',
    scheduleHint: 'Bấm để thêm lượt',
    goToDate: 'Chọn ngày',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    resizePanel: 'Kéo để đổi độ rộng',
    selectView: 'Chọn khung thời gian',
    resources: 'Bàn',
    scales: {
      day: 'Ngày',
      week: 'Tuần',
      month: 'Tháng',
      quarter: 'Quý',
      year: 'Năm',
    },
  },
  formats: {
    dayTitle: 'EEEE, dd/MM/yyyy',
    timeGutter: 'HH:mm',
    eventTime: 'HH:mm',
    monthTitle: 'MM/yyyy',
  },
};

type BoardView = 'timeline' | 'list';

export default function ReservationBoard() {
  const { t } = useI18n();
  const [date, setDate] = useState(() => toDateInputValue(new Date()));
  const [status, setStatus] = useState<ReservationStatusType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [tableNodeId, setTableNodeId] = useState<string>(ALL_TABLES);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [view, setView] = useState<BoardView>('timeline');

  const { data: profileData } = useMeProfile();
  const profile = profileData?.payload as
    | { branch?: { id: number } | null }
    | undefined;
  const branchId = profile?.branch?.id;

  const tablesQuery = useListTableNode({ limit: 200, page: 1 });
  const tables = useMemo(
    () => tablesQuery.data?.payload?.data ?? [],
    [tablesQuery.data?.payload?.data],
  );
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
      ...(rangeInvalid ? {} : (range ?? {})),
      ...(status === 'ALL' ? {} : { status }),
      ...(tableNodeId === ALL_TABLES || tableNodeId === UNASSIGNED
        ? {}
        : { tableNodeId: Number(tableNodeId) }),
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
  const rows = useMemo(
    () => listQuery.data?.payload?.data ?? [],
    [listQuery.data?.payload?.data],
  );

  /**
   * Lọc "chưa xếp bàn" ở FE: BE nhận `tableNodeId` của một bàn cụ thể, còn "chưa xếp bàn" là
   * `tableNode = null`. Lọc tại đây để không gửi lên một tham số mà BE không hiểu.
   */
  const visibleRows = useMemo(
    () =>
      tableNodeId === UNASSIGNED ? rows.filter((row) => !row.tableNode) : rows,
    [rows, tableNodeId],
  );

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
      toast.error(
        getApiErrorMessage(error, t('Không đổi được trạng thái lượt đặt bàn')),
      );
    }
  };

  const { resources, events } = useMemo(
    () => buildTimeline(visibleRows, tableOptions, date),
    [visibleRows, tableOptions, date],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        {/*
          Một nút ngày, không phải `<input type="date">`: mọi bộ lọc ngày khác trong app (Sổ quỹ,
          Sổ cái, Đối soát, Báo cáo, Đơn hàng) đều là nút mở popover với mốc nhanh. Ô native ở đây
          là chỗ duy nhất còn lệch kiểu.
        */}
        <DatePickerButton value={date} onChange={setDate} />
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
            onValueChange={(value) =>
              setStatus(value as ReservationStatusType | 'ALL')
            }
          >
            <SelectTrigger id="reservation-status" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('Tất cả')}</SelectItem>
              {(Object.keys(statusLabels) as ReservationStatusType[]).map(
                (value) => (
                  <SelectItem key={value} value={value}>
                    {t(statusLabels[value])}
                  </SelectItem>
                ),
              )}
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
              <SelectItem value={UNASSIGNED}>{t('Chưa xếp bàn')}</SelectItem>
              {tableOptions.map((node) => (
                <SelectItem key={node.id} value={String(node.id)}>
                  {node.area?.name
                    ? `${node.name} · ${node.area.name}`
                    : node.name}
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
          {t('{count} lượt', {
            count: listQuery.data?.payload?.total ?? visibleRows.length,
          })}
        </div>
      </div>

      {rangeInvalid && (
        <p className="text-sm font-medium text-rose-600" role="alert">
          {t('Giờ bắt đầu phải trước giờ kết thúc')}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-1 rounded-md border p-0.5"
          role="tablist"
          aria-label={t('Cách xem')}
        >
          {(['timeline', 'list'] as const).map((mode) => (
            <Button
              key={mode}
              type="button"
              size="sm"
              variant={view === mode ? 'secondary' : 'ghost'}
              role="tab"
              aria-selected={view === mode}
              onClick={() => setView(mode)}
            >
              {mode === 'timeline' ? t('Theo giờ') : t('Danh sách')}
            </Button>
          ))}
        </div>
      </div>

      {view === 'timeline' && (
        <ReservationTimeline
          date={date}
          onDateChange={setDate}
          resources={resources}
          events={events}
          loading={listQuery.isLoading}
          emptyMessage={
            dirty
              ? t('Không có lượt đặt bàn nào khớp bộ lọc')
              : t('Không có lượt đặt bàn nào trong ngày này')
          }
        />
      )}

      {view === 'list' && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">{t('Giờ')}</TableHead>
                <TableHead>{t('Khách')}</TableHead>
                <TableHead>{t('Bàn')}</TableHead>
                <TableHead className="w-32">{t('Trạng thái')}</TableHead>
                <TableHead className="w-40">{t('Cọc')}</TableHead>
                <TableHead className="w-[22rem] text-right">
                  {t('Hành động')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listQuery.isLoading && (
                <SkeletonRows
                  columns={6}
                  label={t('Đang tải danh sách đặt bàn…')}
                />
              )}
              {!listQuery.isLoading && visibleRows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    {/* câu khác nhau để lễ tân biết "ngày này không có khách" ≠ "bộ lọc không khớp" */}
                    {dirty
                      ? t('Không có lượt đặt bàn nào khớp bộ lọc')
                      : t('Không có lượt đặt bàn nào trong ngày này')}
                  </TableCell>
                </TableRow>
              )}
              {visibleRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium tabular-nums">
                    {formatTime(row.reservationTime)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{row.customerName}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.customerPhone} ·{' '}
                      {t('{count} người', { count: row.guestCount })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{row.tableNode?.name ?? '—'}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.tableNode?.area?.name ?? ''}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusBadgeVariant[row.status]}>
                      {t(statusLabels[row.status])}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {row.depositAmount ? (
                      <span className="text-sm">
                        {formatMoney(row.depositAmount)}
                        <span className="ml-1 text-xs text-muted-foreground">
                          {row.depositKind === 'PREPAYMENT'
                            ? t('trả trước')
                            : t('bảo đảm')}
                        </span>
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {t('không cọc')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      {row.allowedActions.map((action) => (
                        <Button
                          key={action}
                          size="sm"
                          variant={
                            destructiveActions.includes(action)
                              ? 'destructive'
                              : 'outline'
                          }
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
      )}

      <p className="text-xs text-muted-foreground">
        {t(
          'Mỗi thanh là một lượt đặt, xếp theo bàn và giờ khách tới. Bấm một thanh để xem chi tiết.',
        )}
      </p>
    </div>
  );
}

/**
 * Dựng cây hàng + thanh cho timeline.
 *
 * Hàng là **bàn**, nhóm theo khu vực — đúng cách lễ tân nhìn sảnh. Lượt chưa xếp bàn gom vào một
 * hàng riêng ở cuối: nếu bỏ đi thì những lượt đó biến mất khỏi sơ đồ, mà đó lại là việc cần làm
 * trước tiên.
 */
function buildTimeline(
  rows: ReservationStaffRowType[],
  tableOptions: Array<{
    id: number;
    name: string;
    area?: { name: string } | null;
  }>,
  date: string,
): {
  resources: GanttResource[];
  events: GanttEvent<ReservationStaffRowType>[];
} {
  const dayStart = startOfDay(new Date(`${date}T00:00:00`));
  const known = new Map(tableOptions.map((node) => [node.id, node]));

  // Bàn nào có khách hôm nay mà chưa nằm trong danh sách bàn đang hoạt động (bàn đã ẩn/xoá) vẫn
  // phải hiện, nếu không lượt đặt của nó mất khỏi sơ đồ.
  const byId = new Map<string, { id: string; title: string; area: string }>();
  for (const row of rows) {
    const id = row.tableNode?.id ? String(row.tableNode.id) : UNASSIGNED;
    if (byId.has(id)) continue;
    const fromList = row.tableNode?.id
      ? known.get(row.tableNode.id)
      : undefined;
    byId.set(id, {
      id,
      title: row.tableNode?.name ?? fromList?.name ?? 'Chưa xếp bàn',
      area: row.tableNode?.area?.name ?? fromList?.area?.name ?? 'Khác',
    });
  }
  // Sàn trống vẫn hiện đủ bàn để thấy chỗ còn trống — đó chính là câu hỏi của quầy.
  for (const node of tableOptions) {
    const id = String(node.id);
    if (!byId.has(id))
      byId.set(id, { id, title: node.name, area: node.area?.name ?? 'Khác' });
  }

  const groups = new Map<string, GanttResource[]>();
  for (const item of Array.from(byId.values())) {
    const children = groups.get(item.area) ?? [];
    children.push({ id: item.id, title: item.title });
    groups.set(item.area, children);
  }
  // "Chưa xếp bàn" luôn ở cuối: nó là việc cần xử lý, không phải một khu vực.
  const resources: GanttResource[] = Array.from(groups.entries())
    .sort(([a], [b]) =>
      a === 'Khác' ? 1 : b === 'Khác' ? -1 : a.localeCompare(b, 'vi'),
    )
    .map(([area, children]) => ({
      id: `area-${area}`,
      title: area,
      children: children.sort((a, b) => a.title.localeCompare(b.title, 'vi')),
    }));

  const events: GanttEvent<ReservationStaffRowType>[] = rows.map((row) => {
    const start = new Date(row.reservationTime);
    // BE không trả thời lượng: mỗi lượt chiếm SLOT_MINUTES để thanh có độ dài đọc được. Lượt đã
    // xong/huỷ/không tới vẫn vẽ đúng giờ, chỉ khác màu.
    const end = new Date(start.getTime() + SLOT_MINUTES * 60_000);
    const resourceId = row.tableNode?.id
      ? String(row.tableNode.id)
      : UNASSIGNED;
    return {
      id: `res-${row.id}`,
      title: `${formatTime(row.reservationTime)} · ${row.customerName} (${row.guestCount})`,
      start,
      end,
      allDay: false,
      color: statusBarColor[row.status],
      resourceId,
      // Kéo thả đổi giờ là đổi nghiệp vụ (bếp, cọc, bàn) — không có route nào cho việc đó ở BE.
      draggable: false,
      resizable: false,
      data: row,
    };
  });

  return { resources, events };
}

function ReservationTimeline({
  date,
  onDateChange,
  resources,
  events,
  loading,
  emptyMessage,
}: {
  date: string;
  onDateChange: (value: string) => void;
  resources: GanttResource[];
  events: GanttEvent<ReservationStaffRowType>[];
  loading: boolean;
  emptyMessage: string;
}) {
  const { t } = useI18n();
  // Ngày đang xem là mốc của trục thời gian, không phải "bây giờ": mở sơ đồ của ngày mai mà nhảy
  // về hôm nay là sai ngay từ cái nhìn đầu.
  const anchor = useMemo(
    () => startOfDay(new Date(`${date}T00:00:00`)),
    [date],
  );

  if (!loading && events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed py-16 text-center">
        <CircleDashed className="h-6 w-6 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        <p className="text-xs text-muted-foreground">
          {t('Đổi ngày hoặc xoá bộ lọc để xem lượt khác.')}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border">
      <Gantt
        key={date}
        events={events}
        resources={resources}
        scale="day"
        date={anchor}
        locale={vi}
        i18n={GANTT_I18N}
        timeZone="Asia/Ho_Chi_Minh"
        loading={loading}
        interactions={{ drag: false, resize: false, selectSlot: false }}
        // Ngày đang xem là toàn bộ phạm vi: lượt đặt ngoài ngày này không thuộc màn hình.
        rangeBounds={{
          min: anchor,
          max: new Date(anchor.getTime() + 24 * 60 * 60 * 1000 - 1),
        }}
        infiniteScroll={false}
        rowCheckboxes={false}
        summaryBars={false}
        baselineBars={false}
        dependencyLines={false}
        displayScheduleHint={false}
        displayCreateTaskHint={false}
        zoomControl={false}
        offscreenIndicators
        treePanel={{ width: 220 }}
        interval={60}
        scheduleMode="multiple"
        rowAlign="center"
        classNames={{ view: 'text-xs' }}
        className="h-[520px] w-full"
        // Điều hướng ngày trên timeline phải đổi đúng ô ngày của bộ lọc, nếu không hai chỗ lệch nhau.
        onDateChange={(next) => {
          const value = toDateInputValue(next);
          if (value !== date) onDateChange(value);
        }}
        renderEvent={({ occurrence }) => {
          const row = occurrence.event.data;
          if (!row) return null;
          return (
            <span className="flex min-w-0 items-center gap-1.5">
              <Users className="h-3 w-3 shrink-0 opacity-80" aria-hidden />
              <span className="truncate font-medium">{row.customerName}</span>
              <span className="shrink-0 opacity-80">· {row.guestCount}</span>
              {row.depositAmount ? (
                <span className="shrink-0 opacity-80">· {t('cọc')}</span>
              ) : null}
            </span>
          );
        }}
      >
        <div className="flex flex-wrap items-center gap-2 border-b pe-3">
          <GanttNav className="min-w-0 flex-1 border-b-0">
            <GanttNavToday />
            <div className="flex items-center">
              <GanttNavPrev />
              <GanttNavNext />
            </div>
            <GanttTitle />
            <GanttDatePicker />
            <div className="grow" />
          </GanttNav>
          <GanttToolbar>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden />
              <span>{t('Theo giờ khách tới')}</span>
            </div>
          </GanttToolbar>
        </div>
        <GanttView />
      </Gantt>
    </div>
  );
}
