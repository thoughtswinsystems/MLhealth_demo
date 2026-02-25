"use client";
import { usePathname } from "next/navigation";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const pathname = usePathname();

  // Check if we're on a chat page - if so, don't render the navbar
  const isChatPage = pathname?.includes("/chatApp/");

  if (isChatPage) {
    return <>{children}</>;
  }

  // Since we removed workspace functionality, just return children directly
  return <>{children}</>;
};

export default Layout;
