import React from 'react';

interface ReebookLogoProps {
  variant?: 'auth' | 'header';
}

export const ReebookLogo: React.FC<ReebookLogoProps> = ({ variant = 'auth' }) => {
  if (variant === 'header') {
    return (
      <span className="text-[22px] font-bold tracking-tight text-white/95 whitespace-nowrap shrink-0 select-none">
        FastBook
      </span>
    );
  }

  return (
    <div className="flex flex-col items-center select-none">
      <div className="w-[54px] h-[54px] rounded-[16px] border-[2.5px] border-[#1A73E8] bg-white p-[3px] shadow-sm flex items-center justify-center">
        <div className="w-full h-full rounded-[11px] border-[1.5px] border-[#1A73E8]/35 flex items-center justify-center bg-[#F8FBFF]">
          <span className="text-[30px] font-extrabold leading-none text-[#1A73E8] tracking-tighter">
            F
          </span>
        </div>
      </div>
      <span className="mt-2.5 text-[28px] font-extrabold tracking-tight text-[#1A73E8] leading-none">
        FastBook
      </span>
    </div>
  );
};
