export default defineAppConfig({
  ui: {
    modal: {
      slots: {
        overlay: "fixed inset-0 bg-black/75 backdrop-blur-md z-50",
        content: "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg bg-[#0d0d14]/95 border border-white/12 rounded-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col focus:outline-none text-white",
        header: "px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]",
        body: "p-6 overflow-y-auto max-h-[80vh] flex-1 text-white",
        footer: "px-6 py-4 border-t border-white/10 flex items-center justify-end gap-3 bg-white/[0.02]",
        title: "text-base font-bold text-white flex items-center gap-2",
        close: "absolute top-4 end-4 w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
      }
    },
    toast: {
      slots: {
        root: "bg-[#12121a]/95 border border-white/15 backdrop-blur-xl rounded-xl shadow-2xl p-4 text-white",
        title: "text-sm font-semibold text-white",
        description: "text-xs text-zinc-400 mt-0.5",
        close: "text-zinc-400 hover:text-white"
      }
    }
  }
})
