import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '../lib/utils';

export const MetricCard = ({ 
  label, 
  value, 
  subValue, 
  icon: Icon, 
  trend, 
  variant = 'default',
  testId 
}) => {
  const variantStyles = {
    default: 'border-gray-200',
    success: 'border-l-4 border-l-emerald-500',
    warning: 'border-l-4 border-l-amber-500',
    danger: 'border-l-4 border-l-[#E11D48]',
  };

  const valueColors = {
    default: 'text-[#1A1A1A]',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    danger: 'text-[#E11D48]',
  };

  return (
    <div 
      className={cn(
        "bg-white border rounded-md p-4 transition-all duration-200 hover:shadow-sm",
        variantStyles[variant]
      )}
      data-testid={testId}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <div className="flex items-baseline gap-2">
            <p 
              className={cn(
                "text-2xl font-bold tracking-tight",
                valueColors[variant]
              )}
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              {value}
            </p>
            {trend && (
              <span className={cn(
                "flex items-center text-xs font-medium",
                trend === 'up' ? "text-emerald-600" : "text-red-600"
              )}>
                {trend === 'up' ? (
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-0.5" />
                )}
              </span>
            )}
          </div>
          {subValue && (
            <p className="text-xs text-gray-400 mt-1">{subValue}</p>
          )}
        </div>
        {Icon && (
          <div className="p-2 bg-gray-50 rounded-md">
            <Icon className="w-5 h-5 text-gray-400" />
          </div>
        )}
      </div>
    </div>
  );
};
