import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-center"
      duration={5000}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast !bg-white !text-neutral-900 !border !border-neutral-200 !shadow-[0_10px_30px_-10px_rgba(0,0,0,0.15)] !rounded-2xl !p-4 !text-[15px] !min-h-[60px] !flex !items-start !gap-3 dark:!bg-neutral-900 dark:!text-neutral-50 dark:!border-neutral-800",
          title: "!text-[15px] !font-semibold !leading-snug",
          description: "!text-[13px] !text-neutral-500 dark:!text-neutral-400",
          icon: "!text-neutral-500 dark:!text-neutral-400 !mt-0.5",
          actionButton: "group-[.toast]:!bg-neutral-900 group-[.toast]:!text-white dark:group-[.toast]:!bg-white dark:group-[.toast]:!text-neutral-900",
          cancelButton: "group-[.toast]:!bg-neutral-100 group-[.toast]:!text-neutral-600 dark:group-[.toast]:!bg-neutral-800 dark:group-[.toast]:!text-neutral-300",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
