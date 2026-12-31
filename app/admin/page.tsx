import { AdminDashboard } from '@/components/AdminDashboard';
import { NodomToastHost } from '@/components/NodomToastHost';

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#f3f7f4]">
      <AdminDashboard />
      <NodomToastHost />
    </div>
  );
}
