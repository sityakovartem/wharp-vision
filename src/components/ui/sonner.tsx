import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-center"
      duration={6000}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast !bg-surface !text-foreground !border-2 !border-primary !shadow-[0_20px_60px_-15px_color-mix(in_oklab,var(--primary)_60%,transparent)] !rounded-xl !p-4 !text-base !min-h-[64px] !flex !items-start !gap-3",
          title: "!text-base !font-semibold !leading-snug",
          description: "!text-sm !text-muted-foreground",
          icon: "!text-primary !mt-0.5",
          actionButton: "group-[.toast]:!bg-primary group-[.toast]:!text-primary-foreground",
          cancelButton: "group-[.toast]:!bg-muted group-[.toast]:!text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
