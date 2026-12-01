import ManageShell from '@/app/manage/manage-shell';

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <ManageShell>{children}</ManageShell>;
}
