import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary caught an error]:", error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 font-sans bg-[#F4F7F9]">
          <div className="max-w-md w-full bg-white rounded-[4px] border border-[#D5E2E7] shadow-float p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-[4px] bg-red-50 border border-red-200 text-[#C83E2B] mx-auto flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-[18px] font-semibold text-[#152329]">
                Đã xảy ra lỗi hiển thị
              </h3>
              <p className="text-[13px] text-[#465860] leading-relaxed bg-[#F7FAFB] border border-[#E5E9F0] p-3 rounded-[4px] text-left break-all">
                {this.state.error?.message ||
                  "Vui lòng tải lại trang hoặc quay về trang chủ để tiếp tục."}
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="h-9 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Tải lại</span>
              </button>
              <a
                href="/"
                className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[13px] font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Trang chủ</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
