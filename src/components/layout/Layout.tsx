import React, { ReactNode, lazy, Suspense } from "react";
import Header from "./Header";
import Footer from "./Footer";
import DeferredRender from "@/components/performance/DeferredRender";

// Lazy-load all non-critical layout components
const ScrollToTopButton = lazy(() => import("./ScrollToTopButton"));
const MobileStickyBar = lazy(() => import("./MobileStickyBar"));
const FloatingWhatsAppButton = lazy(() => import("./FloatingWhatsAppButton"));

interface LayoutProps {
  children: ReactNode;
  pilot?: boolean;
}

const Layout = ({ children, pilot }: LayoutProps) => {
  return (
    <div className="t3p-interior min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pb-[60px] lg:pb-0">{children}</main>
      <Footer pilot={pilot} />
      <DeferredRender strategy="idle" timeoutMs={1000}>
        <Suspense fallback={null}>
          {pilot ? <div className="hidden lg:block"><ScrollToTopButton /></div> : <ScrollToTopButton />}
          <MobileStickyBar />
          <FloatingWhatsAppButton />
        </Suspense>
      </DeferredRender>
    </div>
  );
};

export default Layout;
