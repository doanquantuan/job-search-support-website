import React, { forwardRef } from 'react';

export const FormInput = forwardRef(function FormInput(
  { id, error, disabled, className = '', ...props },
  ref,
) {
  const baseStyle =
    'w-full h-10 px-3 rounded-[4px] border text-[14px] transition-colors duration-150 focus:outline-none';
  const stateStyle = disabled
    ? 'border-[#D5E2E7] bg-[#F4F7F9] text-[#4F616A] cursor-not-allowed'
    : error
    ? 'border-[#C83E2B] bg-[#FEF2F2] text-[#152329] focus:border-[#C83E2B]'
    : 'border-[#D5E2E7] bg-white text-[#152329] placeholder:text-[#4F616A] focus:border-[#005F78]';

  return (
    <input
      ref={ref}
      id={id}
      disabled={disabled}
      className={`${baseStyle} ${stateStyle} ${className}`}
      {...props}
    />
  );
});
