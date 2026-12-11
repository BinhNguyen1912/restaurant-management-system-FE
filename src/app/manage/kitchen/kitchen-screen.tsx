'use client';

import { useState } from 'react';

import KitchenBoard from '@/app/manage/kitchen/kitchen-board';
import { useMeProfile } from '@/app/queries/useAccount';
import { useGetBranches } from '@/app/queries/useBranch';
import { T } from '@/components/t';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/locale-provider';

/**
 * Màn hình bếp theo chi nhánh.
 *
 * Nhân viên đã gắn chi nhánh thì không thấy ô chọn — chi nhánh lấy từ token (và BE cũng ép về chi
 * nhánh của họ, nên gửi `branchId` khác cũng vô ích). ADMIN là cấp tổng nên phải chọn: bếp của hai
 * chi nhánh là hai hàng đợi khác nhau, trộn lại thì món ra nhầm quán.
 *
 * Tài khoản KHÔNG gắn chi nhánh (ADMIN của chuỗi) thì BE trả 400 `Error.BranchRequired` khi chưa
 * chọn — nên bảng chỉ được vẽ sau khi đã có chi nhánh; vẽ trước chỉ để hiện một khung lỗi.
 */
export default function KitchenScreen() {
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
          <Label htmlFor="kitchen-branch">
            <T>Chi nhánh</T>
          </Label>
          <select
            id="kitchen-branch"
            data-testid="kitchen-branch"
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
      {branchId === undefined ? (
        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          <T>Chọn chi nhánh để mở hàng đợi của bếp</T>
        </p>
      ) : (
        <KitchenBoard
          branchId={branchId}
          branchName={
            myBranchId
              ? (branches?.payload?.data ?? []).find(
                  (branch) => branch.id === myBranchId,
                )?.name
              : (branches?.payload?.data ?? []).find(
                  (branch) => branch.id === branchId,
                )?.name
          }
        />
      )}
    </>
  );
}
