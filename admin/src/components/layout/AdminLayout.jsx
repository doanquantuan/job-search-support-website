import { Outlet } from "react-router-dom";
import { AdminSidebar } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { useUIStore } from "@/store/useUIStore";

export function AdminLayout() {
  const { isSidebarCollapsed, toggleSidebar } = useUIStore();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AdminSidebar collapsed={isSidebarCollapsed} setCollapsed={toggleSidebar} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <AdminHeader />

        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-gray-100 dark:bg-background">
          <Outlet />
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}

export default AdminLayout;
