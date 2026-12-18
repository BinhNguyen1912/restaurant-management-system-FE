'use client';

import { Fragment, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SkeletonRows } from '@/components/ui/skeleton';
import { useGetTrialBalance } from '@/app/queries/useLedgerEntry';
import { formatCurrency } from '@/lib/utils';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';
import DateRangePresetSelect from '@/components/date-range-preset-select';
import type { DatePreset } from '@/lib/date-presets';
import { cn } from '@/lib/utils';

/**
 * Bảng cân đối phát sinh — công cụ để KIỂM CHỨNG hạch toán.
 *
 * Vì sao cần bảng này bên cạnh khối "Sổ cái đang cân": cân chỉ chứng minh mỗi bút toán có đủ hai
 * vế. Nó không nói gì về việc các vế đó có ĐÚNG TÀI KHOẢN hay không. Một lần hạch toán sai kiểu
 * "xuất kho ghi Có INVENTORY nhưng chưa từng nhập kho ghi Nợ INVENTORY" vẫn cho sổ cân tuyệt đối,
 * trong khi kho là số âm cả tỷ.
 *
 * Vì vậy bảng này nhìn theo hướng khác: số dư từng tài khoản có đi ngược bản chất của nó không.
 * Tài khoản ASSET/EXPENSE mà âm, hoặc LIABILITY/EQUITY/REVENUE mà dương, là chỗ phải mở ra xem.
 *
 * Cột "Loại" giữ tiếng Anh (ASSET…) vì đó là tên nhóm tài khoản kế toán, không phải nhãn giao
 * diện; dịch ra sẽ làm người làm kế toán khó đối chiếu với chuẩn.
 */
const TYPE_LABEL: Record<string, string> = {
  ASSET: 'Tài sản',
  LIABILITY: 'Nợ phải trả',
  EQUITY: 'Vốn chủ',
  REVENUE: 'Doanh thu',
  EXPENSE: 'Chi phí',
};

const TYPE_ORDER = [
  'ASSET',
  'LIABILITY',
  'EQUITY',
  'REVENUE',
  'EXPENSE',
] as const;

export default function TrialBalancePanel() {
  const { t } = useI18n();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [preset, setPreset] = useState<DatePreset | undefined>();

  const query = {
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  };
  const balance = useGetTrialBalance(query);
  const data = balance.data?.payload;

  /**
   * Chỉ hiện tài khoản có phát sinh hoặc có số dư. Bảng cân đối chuẩn liệt kê mọi tài khoản, nhưng
   * ở đây mục đích là soi chỗ sai, nên một tá dòng toàn số 0 chỉ làm loãng đúng chỗ cần nhìn.
   */
  const rows = useMemo(
    () =>
      (data?.accounts ?? []).filter(
        (account) =>
          account.opening !== 0 ||
          account.debit !== 0 ||
          account.credit !== 0 ||
          account.closing !== 0,
      ),
    [data],
  );

  const abnormal = rows.filter((row) => row.abnormal);
  const byType = (type: string) => rows.filter((row) => row.type === type);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {abnormal.length === 0 ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-destructive" />
          )}
          <T>Bảng cân đối phát sinh</T>
        </CardTitle>
        <CardDescription>
          <T>
            Số dư từng tài khoản trong kỳ. Tài khoản tài sản/chi phí mà ra số âm
            — hoặc nợ phải trả/vốn/doanh thu ra số dương — là dấu hiệu ghi sai
            tài khoản, kể cả khi tổng Nợ vẫn bằng tổng Có.
          </T>
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePresetSelect
            value={preset}
            onChange={(range, next) => {
              setFromDate(range.from);
              setToDate(range.to);
              setPreset(next);
            }}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => balance.refetch()}
            disabled={balance.isFetching}
          >
            <RefreshCw
              className={cn(
                'mr-1 h-3 w-3',
                balance.isFetching && 'animate-spin',
              )}
            />
            <T>Tải lại</T>
          </Button>
          {data ? (
            <span className="text-xs text-muted-foreground">
              <T>Tổng phát sinh</T> {formatCurrency(data.totals.debit)}
              {' · '}
              <T>lệch</T>{' '}
              <span
                className={
                  data.totals.difference === 0
                    ? 'text-emerald-600'
                    : 'text-destructive font-medium'
                }
              >
                {formatCurrency(data.totals.difference)}
              </span>
            </span>
          ) : null}
        </div>

        {abnormal.length > 0 ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {t('{count} tài khoản có số dư đi ngược bản chất', {
                count: abnormal.length,
              })}
            </div>
            <ul className="mt-1 grid gap-0.5 text-muted-foreground">
              {abnormal.map((row) => (
                <li key={row.code}>
                  <b className="font-mono text-xs">{row.code}</b> — {row.name}:{' '}
                  <span className="font-medium text-destructive">
                    {formatCurrency(row.closing)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-44">
                  <T>Tài khoản</T>
                </TableHead>
                <TableHead className="w-28">
                  <T>Loại</T>
                </TableHead>
                <TableHead className="text-right">
                  <T>Đầu kỳ</T>
                </TableHead>
                <TableHead className="text-right">
                  <T>Phát sinh Nợ</T>
                </TableHead>
                <TableHead className="text-right">
                  <T>Phát sinh Có</T>
                </TableHead>
                <TableHead className="text-right">
                  <T>Cuối kỳ</T>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {balance.isLoading ? (
                <SkeletonRows columns={6} label={t('Đang tải số dư…')} />
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-sm text-muted-foreground"
                  >
                    <T>Kỳ này chưa có bút toán nào</T>
                  </TableCell>
                </TableRow>
              ) : (
                TYPE_ORDER.map((type) => {
                  const group = byType(type);
                  if (group.length === 0) return null;
                  return (
                    <Fragment key={type}>
                      <TableRow className="hover:bg-transparent">
                        <TableCell
                          colSpan={6}
                          className="bg-muted/50 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                        >
                          {TYPE_LABEL[type] ?? type}
                        </TableCell>
                      </TableRow>
                      {group.map((row) => (
                        <TableRow key={row.code}>
                          <TableCell>
                            <div className="font-mono text-xs">{row.code}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.name}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.type}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">
                            {formatCurrency(row.opening)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrency(row.debit)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrency(row.credit)}
                          </TableCell>
                          <TableCell
                            className={cn(
                              'text-right font-medium tabular-nums',
                              row.abnormal && 'text-destructive',
                            )}
                          >
                            {formatCurrency(row.closing)}
                            {row.abnormal ? (
                              <Badge
                                variant="destructive"
                                className="ml-2 align-middle text-[10px]"
                              >
                                <T>sai</T>
                              </Badge>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
            {rows.length > 0 && data ? (
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="font-medium">
                    <T>Tổng cộng</T>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatCurrency(data.totals.debit)}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatCurrency(data.totals.credit)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right font-medium tabular-nums',
                      data.totals.difference !== 0 && 'text-destructive',
                    )}
                  >
                    {formatCurrency(data.totals.difference)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            ) : null}
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
