'use client';

import { useState } from 'react';
import { Label } from '@/components/ui/label';
import StocktakeBoard from '@/app/manage/stocktake/stocktake-board';
import StockWastePanel from '@/app/manage/stocktake/stock-waste-panel';
import { useMeProfile } from '@/app/queries/useAccount';
import { useGetBranches } from '@/app/queries/useBranch';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';

/**
 * Chọn chi nhánh **một lần** cho cả màn hình.
 *
 * Nhân viên đã gắn chi nhánh thì không thấy ô chọn (chi nhánh lấy từ token). ADMIN là cấp tổng nên
 * phải chọn; nếu mỗi khối tự chọn riêng thì có ngày đếm kho chi nhánh A mà ghi hao hụt sang chi
 * nhánh B — sai số liệu mà không có lỗi nào báo.
 */
export default function StocktakeScreen() {
  const { t } = useI18n();
  const { data: profileData } = useMeProfile();
  const profile = profileData?.payload as
    | { branch?: { id: number } | null }
    | undefined;
  const myBranchId = profile?.branch?.id;
  const { data: branches } = useGetBranches();
  const [pickedBranchId, setPickedBranchId] = useState<number | ''>('');
  const branchId =
    myBranchId ?? (pickedBranchId === '' ? undefined : pickedBranchId);

  return (
    <>
      {!myBranchId && (
        <div className="space-y-1 rounded-lg border p-3">
          <Label htmlFor="stocktake-branch">
            <T>Chi nhánh kiểm kê</T>
          </Label>
          <select
            id="stocktake-branch"
            data-testid="stocktake-branch"
            className="h-9 w-full max-w-xs rounded-md border bg-background px-3 text-sm"
            value={pickedBranchId}
            onChange={(event) =>
              setPickedBranchId(
                event.target.value === '' ? '' : Number(event.target.value),
              )
            }
          >
            <option value="">{t('Chọn chi nhánh')}</option>
            {(branches?.payload?.data ?? []).map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <StocktakeBoard branchId={branchId} />
      <StockWastePanel branchId={branchId} />
    </>
  );
}
