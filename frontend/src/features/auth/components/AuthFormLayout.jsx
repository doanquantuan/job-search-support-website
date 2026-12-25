export function AuthFormLayout({ children, className = '' }) {
  return (
    <main className={`grid min-h-dvh place-items-center bg-[#F4F7F9] px-4 py-6 font-sans text-[#152329] sm:py-10 ${className}`}>
      <div className="w-full max-w-[460px] rounded-lg border border-[#E5E9F0] bg-white p-5 sm:p-8">
        {children}
      </div>
    </main>
  );
}
