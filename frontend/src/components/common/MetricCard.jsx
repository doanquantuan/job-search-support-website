import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, TrendingUp, TrendingDown, Minus } from "lucide-react";

const VALUE_ACCENT = {
  blue: "text-[#005F78]",
  emerald: "text-[#1E7B44]",
  amber: "text-[#9A5506]",
  rose: "text-[#C83E2B]",
  purple: "text-[#152329]",
  neutral: "text-[#152329]",
};

export const MetricCard = ({
  title,
  value,
  subtext,
  change,
  changeType = "positive", // "positive" | "negative" | "neutral"
  icon: Icon,
  color = "neutral",
  link,
  onClick,
  className = "",
}) => {
  const valueAccent = VALUE_ACCENT[color] || "text-[#152329]";

  const content = (
    <div
      className={`bg-white rounded-[4px] p-5 border border-[#D5E2E7] hover:border-[#005F78] transition-colors flex flex-col justify-between relative group ${
        onClick || link ? "cursor-pointer" : ""
      } ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[#4F616A] line-clamp-1">
          {title}
        </span>
        {Icon && <Icon className="w-4 h-4 text-[#005F78] shrink-0" />}
      </div>

      <div className="mt-2.5">
        <div className="flex items-baseline gap-2">
          <p className={`text-[26px] leading-[32px] font-semibold tabular-nums tracking-tight ${valueAccent}`}>
            {value}
          </p>
          {link && (
            <ArrowUpRight className="w-4 h-4 text-[#4F616A] group-hover:text-[#005F78] transition-colors" />
          )}
        </div>

        {(change || subtext) && (
          <div className="text-[12px] text-[#4F616A] mt-1.5 flex items-center gap-1.5">
            {change && (
              <span
                className={`font-semibold inline-flex items-center gap-0.5 tabular-nums ${
                  changeType === "positive"
                    ? "text-[#1E7B44]"
                    : changeType === "negative"
                    ? "text-[#C83E2B]"
                    : "text-[#4F616A]"
                }`}
              >
                {changeType === "positive" && <TrendingUp className="w-3.5 h-3.5" />}
                {changeType === "negative" && <TrendingDown className="w-3.5 h-3.5" />}
                {changeType === "neutral" && <Minus className="w-3.5 h-3.5" />}
                {change}
              </span>
            )}
            {subtext && <span>{subtext}</span>}
          </div>
        )}
      </div>
    </div>
  );

  if (link) {
    return (
      <Link to={link} className="block">
        {content}
      </Link>
    );
  }

  return content;
};

export default MetricCard;
