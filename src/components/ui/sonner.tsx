"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="top-center"
      offset={18}
      mobileOffset={14}
      duration={2600}
      visibleToasts={2}
      toastOptions={{
        style: {
          background: "var(--card)",
          color: "var(--foreground)",
          border: "1px solid var(--border)",
          borderRadius: "18px",
          boxShadow: "var(--float-shadow)",
          fontSize: "13.5px",
          lineHeight: "1.45",
          padding: "11px 14px",
        },
        classNames: {
          title: "!font-medium !text-foreground",
          description: "!text-muted-foreground",
          actionButton: "!bg-primary !text-primary-foreground !rounded-full",
          cancelButton: "!bg-secondary !text-secondary-foreground !rounded-full",
          icon: "!text-primary",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
