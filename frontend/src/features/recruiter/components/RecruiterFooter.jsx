import { Link } from 'react-router-dom';

export function RecruiterFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#00222C] text-sm text-[#DCECF1]">
      <div className="mx-auto flex max-w-[1384px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <span>© {new Date().getFullYear()} Jobloria</span>
        <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/terms" className="hover:underline">Điều khoản</Link>
          <Link to="/privacy" className="hover:underline">Chính sách bảo mật</Link>
          <Link to="/" className="hover:underline">Trang tìm việc</Link>
        </nav>
      </div>
    </footer>
  );
}

export default RecruiterFooter;
