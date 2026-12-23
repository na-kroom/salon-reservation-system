"use client";

import { useState } from "react";
import AppHeader from "@/components/AppHeader";
import Checkout from "@/components/Checkout";
import CustomerAnonymizationManagement from "@/components/CustomerAnonymizationManagement";
import CustomerManagement from "@/components/CustomerManagement";
import CustomerModal from "@/components/CustomerModal";
import CustomerProfileModal from "@/components/CustomerProfileModal";
import CustomerSettings from "@/components/CustomerSettings";
import HiddenCustomersManagement from "@/components/HiddenCustomersManagement";
import HomeDashboard from "@/components/HomeDashboard";
import LoadStatusPanel from "@/components/LoadStatusPanel";
import ProductManagement from "@/components/ProductManagement";
import QuickCustomerForm from "@/components/QuickCustomerForm";
import ReservationModal from "@/components/ReservationModal";
import ReservationPage from "@/components/ReservationPage";
import SalesChart from "@/components/SalesChart";
import ShopProfile from "@/components/ShopProfile";
import { useAuthCheck } from "@/hooks/useAuthCheck";
import { useCustomers } from "@/hooks/useCustomers";
import { useProducts } from "@/hooks/useProducts";
import { useReservationForm } from "@/hooks/useReservationForm";
import { useReservations } from "@/hooks/useReservations";
import { useSales } from "@/hooks/useSales";
import { useShopProfile } from "@/hooks/useShopProfile";
import type { Customer } from "@/types/Customer";
import type { Page } from "@/types/Page";
import type { Reservation } from "@/types/Reservation";
import { RESERVATION_TIMES } from "@/utils/businessHours";
import { formatLocalDate } from "@/utils/date";
import { calculateMonthlySales, calculateTodaySales } from "@/utils/sales";

export default function Home() {
  const [currentPage, setCurrentPage] = useState<Page>("home");
  const [date, setDate] = useState(new Date());
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [profileCustomer, setProfileCustomer] = useState<Customer | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const isAuthChecked = useAuthCheck();
  const shop = useShopProfile();
  const { reservations, setReservations, ...reservationsLoad } = useReservations();
  const { customers, setCustomers, ...customersLoad } = useCustomers();
  const { products, setProducts, ...productsLoad } = useProducts();
  const { sales, ...salesLoad } = useSales(currentPage === "home");
  const form = useReservationForm({ reservations, setReservations, date, setDate });

  const dataSources = [
    { name: "予約", ...reservationsLoad },
    { name: "顧客", ...customersLoad },
    { name: "商品", ...productsLoad },
  ];
  const failedSources = isAuthChecked
    ? dataSources.filter((source) => source.status === "error")
    : [];
  const isDataReady = isAuthChecked && dataSources.every((source) => source.status === "ready");

  const today = new Date();
  const todayReservations = reservations.filter((item) => item.date === formatLocalDate(today));
  const isSalesReady = salesLoad.status === "ready";

  const openCustomerProfile = (customer: Customer) => {
    setProfileCustomer(customer);
    setIsProfileOpen(true);
  };

  const returnToReservationForm = () => {
    setCurrentPage("reservation");
    form.open();
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <AppHeader shopName={shop.name} currentPage={currentPage} onNavigate={setCurrentPage} />

      <div className="max-w-7xl mx-auto px-8 py-8">
        {!isDataReady ? (
          <LoadStatusPanel
            failedNames={failedSources.map((source) => source.name)}
            onRetry={() => failedSources.forEach((source) => source.reload())}
          />
        ) : (
          <>
            {currentPage === "home" && (
              <>
                <HomeDashboard
                  todayReservationCount={todayReservations.length}
                  completedCount={todayReservations.filter((item) => item.status === "completed").length}
                  todaySales={isSalesReady ? calculateTodaySales(sales, today) : null}
                  monthlySales={isSalesReady ? calculateMonthlySales(sales, today) : null}
                  customerCount={customers.length}
                  todayReservations={todayReservations}
                  reservations={reservations}
                  onOpenReservations={(selectedDate) => {
                    setDate(selectedDate);
                    setCurrentPage("reservation");
                  }}
                />
                {isSalesReady ? (
                  <SalesChart sales={sales} />
                ) : (
                  <div className="mt-6">
                    <LoadStatusPanel
                      failedNames={salesLoad.status === "error" ? ["売上"] : []}
                      onRetry={salesLoad.reload}
                    />
                  </div>
                )}
              </>
            )}

            {currentPage === "reservation" && (
              <ReservationPage
                date={date}
                setDate={setDate}
                onNewReservation={form.openNew}
                customers={customers}
                times={RESERVATION_TIMES}
                reservations={reservations}
                selectedDate={formatLocalDate(date)}
                setSelectedReservation={setSelectedReservation}
                setIsCustomerModalOpen={setIsDetailOpen}
              />
            )}

            {currentPage === "customer" && (
              <CustomerManagement
                customers={customers}
                reservations={reservations}
                setCustomers={setCustomers}
                onReserve={form.openWithCustomer}
                onOpenCustomerSettings={() => setCurrentPage("customer-settings")}
                onOpenCustomerProfile={openCustomerProfile}
              />
            )}

            {currentPage === "customer-settings" && <CustomerSettings onNavigate={setCurrentPage} />}

            {currentPage === "hidden-customers" && (
              <HiddenCustomersManagement
                customers={customers}
                setCustomers={setCustomers}
                onBack={() => setCurrentPage("customer-settings")}
              />
            )}

            {currentPage === "customer-anonymization" && (
              <CustomerAnonymizationManagement
                customers={customers}
                reservations={reservations}
                onBack={() => setCurrentPage("customer-settings")}
              />
            )}

            {currentPage === "customer-register" && (
              <QuickCustomerForm
                onCreated={(created) => {
                  setCustomers((prev) => [...prev, created]);
                  form.selectCustomer(created);
                  returnToReservationForm();
                }}
                onBack={returnToReservationForm}
              />
            )}

            {currentPage === "product" && (
              <ProductManagement products={products} setProducts={setProducts} />
            )}

            {currentPage === "checkout" && (
              <Checkout
                reservations={reservations}
                setReservations={setReservations}
                products={products}
              />
            )}

            {currentPage === "profile" && <ShopProfile shop={shop} />}

            <ReservationModal
              isOpen={form.isOpen}
              isEditing={form.isEditing}
              customers={customers}
              customer={form.customer}
              setCustomer={form.setCustomer}
              customerId={form.customerId}
              setCustomerId={form.setCustomerId}
              date={date}
              setDate={setDate}
              times={RESERVATION_TIMES}
              startTime={form.startTime}
              setStartTime={form.setStartTime}
              duration={form.duration}
              setDuration={form.setDuration}
              endTime={form.endTime}
              lane={form.lane}
              setLane={form.setLane}
              memo={form.memo}
              setMemo={form.setMemo}
              onSubmit={form.submit}
              onClose={form.close}
              onCreateNewCustomer={() => {
                form.close();
                setCurrentPage("customer-register");
              }}
            />

            <CustomerModal
              isOpen={isDetailOpen}
              onClose={() => setIsDetailOpen(false)}
              selectedReservation={selectedReservation}
              setSelectedReservation={setSelectedReservation}
              setReservations={setReservations}
              products={products}
              onEdit={form.openEdit}
              onOpenCustomerProfile={(id) => {
                const found = customers.find((item) => item.id === id);
                if (found) openCustomerProfile(found);
              }}
            />

            <CustomerProfileModal
              isOpen={isProfileOpen}
              customer={profileCustomer}
              reservations={reservations}
              onClose={() => setIsProfileOpen(false)}
              onOpenReservation={(reservation) => {
                setSelectedReservation(reservation);
                setIsProfileOpen(false);
                setIsDetailOpen(true);
              }}
            />
          </>
        )}
      </div>
    </main>
  );
}
