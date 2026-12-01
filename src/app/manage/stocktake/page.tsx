import StocktakeScreen from '@/app/manage/stocktake/stocktake-screen';

export default function StocktakePage() {
  return (
    <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <div className="space-y-4">
        <StocktakeScreen />
      </div>
    </main>
  );
}
