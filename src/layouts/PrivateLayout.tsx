import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useNavigate } from 'react-router-dom';
import { ROUTES } from "@/shared/utils/routes";
import DashboardLayout from '@/components/DashboardLayout';

const PrivateLayout = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(ROUTES.userList);

  const handlePageChange = (page: string) => {
    setCurrentPage(page);
    navigate(page);
  };

  return (
    <DashboardLayout currentPage={currentPage} onPageChange={handlePageChange}>
      <Outlet />
    </DashboardLayout>
  );
};

export default PrivateLayout;
