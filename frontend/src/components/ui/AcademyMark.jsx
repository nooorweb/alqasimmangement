import { BarChart3 } from 'lucide-react';
import { activeAcademy } from '../../config/academy';

const AcademyMark = ({ collapsed = false, iconClassName = 'h-8 w-8', textClassName = '' }) => {
  const academy = activeAcademy;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
        {academy.logo ? (
          <img src={academy.logo} alt={`${academy.academyName} logo`} className="h-8 w-8 object-contain" />
        ) : (
          <BarChart3 className={iconClassName} aria-hidden="true" />
        )}
      </div>
      {!collapsed && (
        <div className={`min-w-0 ${textClassName}`}>
          <h1 className="truncate text-base font-medium leading-5 text-white">{academy.shortName}</h1>
          <p className="truncate text-xs text-primary-100/65">{academy.portalTitle}</p>
        </div>
      )}
    </div>
  );
};

export default AcademyMark;
