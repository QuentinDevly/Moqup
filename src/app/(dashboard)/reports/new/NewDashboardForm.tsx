"use client";

import { useRouter } from "next/navigation";
import ReportBuilder from "@/components/reports/ReportBuilder";

interface NewDashboardFormProps {
  isClientView: boolean;
}

export default function NewDashboardForm({ isClientView }: NewDashboardFormProps) {
  const router = useRouter();

  const handleSave = async (
    name: string,
    description: string,
    widgets: unknown[]
  ) => {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        isClientView,
      }),
    });

    if (response.ok) {
      const dashboard = await response.json();

      // Update with widgets
      await fetch(`/api/reports/${dashboard.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgets }),
      });

      router.push(`/reports/${dashboard.id}`);
    }
  };

  const handleCancel = () => {
    router.push("/reports");
  };

  return (
    <ReportBuilder
      dashboard={null}
      onSave={handleSave}
      onCancel={handleCancel}
      isClientView={isClientView}
    />
  );
}
