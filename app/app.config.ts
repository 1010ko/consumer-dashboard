export default defineAppConfig({
  ui: {
    colors: {
      primary: "primary",
      neutral: "neutral",
    },
    modal: {
      slots: {
        overlay: "fixed inset-0 z-50 bg-[#070708]/80",
        content:
          "fixed top-1/2 left-1/2 z-50 flex w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-n8 bg-[#101012] text-white shadow-[0_24px_64px_rgba(0,0,0,0.7)] focus:outline-none",
        header: "flex items-start gap-3 px-5 pt-5 pb-3",
        wrapper: "flex-1 min-w-0",
        body: "flex-1 overflow-y-auto px-5 pb-5 text-white",
        footer: "flex items-center gap-2 border-t border-n8 bg-n2 px-5 py-4",
        title: "text-base font-extrabold tracking-tight text-white",
        description: "mt-1 text-sm font-semibold text-n56",
        close: "btn btn--tonal btn--icon h-8 w-8 rounded-lg shrink-0",
      },
    },
    toast: {
      slots: {
        root: "rounded-xl border border-n8 bg-[#101012] p-4 text-white shadow-[0_16px_40px_rgba(0,0,0,0.6)]",
        title: "text-sm font-bold text-white",
        description: "mt-0.5 text-xs font-semibold text-n56",
        icon: "size-5",
        close: "text-n56 hover:text-white",
      },
    },
  },
})
