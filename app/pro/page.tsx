import { ProDashboard } from '@/components/ProDashboard';
import { NodomToastHost } from '@/components/NodomToastHost';

export default function ProPage() {
  return (
    <div className="min-h-screen bg-[#f3f7f4]">
      <ProDashboard />
      <NodomToastHost />
    </div>
  );
}
