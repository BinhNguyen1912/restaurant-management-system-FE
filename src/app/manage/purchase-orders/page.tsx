import PurchaseOrderScreen from '@/app/manage/purchase-orders/purchase-order-screen';

export default function PurchaseOrdersPage() {
  return (
    <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <div className="space-y-4">
        <PurchaseOrderScreen />
      </div>
    </main>
  );
}
