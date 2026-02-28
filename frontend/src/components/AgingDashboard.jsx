import { AlertTriangle } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { Button } from '../components/ui/button';

const BUCKET_CONFIG = {
  '0-30': {
    label: '0-30 Days',
    color: 'bg-emerald-500',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200',
  },
  '31-60': {
    label: '31-60 Days',
    color: 'bg-amber-500',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-200',
  },
  '61-90': {
    label: '61-90 Days',
    color: 'bg-orange-500',
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-700',
    borderColor: 'border-orange-200',
  },
  '90+': {
    label: '90+ Days',
    color: 'bg-red-500',
    bgColor: 'bg-red-50',
    textColor: 'text-red-700',
    borderColor: 'border-red-200',
  },
};

export const AgingDashboard = ({ buckets, selectedBucket, onSelectBucket }) => {
  const totalCases = Object.values(buckets).reduce((sum, b) => sum + b.count, 0);
  const maxAmount = Math.max(...Object.values(buckets).map(b => b.amount));
  
  return (
    <section className="mb-8 animate-fade-in-up stagger-2" data-testid="aging-dashboard">
      <h2 
        className="text-lg font-semibold text-[#1A1A1A] mb-4"
        style={{ fontFamily: 'Manrope, sans-serif' }}
      >
        Denial Aging Dashboard
      </h2>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(BUCKET_CONFIG).map(([key, config]) => {
          const bucket = buckets[key];
          const isSelected = selectedBucket === key;
          const percentage = maxAmount > 0 ? (bucket.amount / maxAmount) * 100 : 0;
          
          return (
            <div
              key={key}
              onClick={() => onSelectBucket(isSelected ? null : key)}
              className={cn(
                "rounded-md p-4 cursor-pointer transition-all duration-200 border-2",
                config.bgColor,
                isSelected ? "border-gray-800 shadow-md scale-[1.02]" : "border-transparent hover:scale-[1.02]"
              )}
              data-testid={`aging-bucket-${key}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={cn("text-sm font-semibold", config.textColor)}>
                  {config.label}
                </span>
                {key === '90+' && bucket.count > 0 && (
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                )}
              </div>
              
              <p 
                className={cn("text-3xl font-bold mb-1", config.textColor)}
                style={{ fontFamily: 'Manrope, sans-serif' }}
              >
                {bucket.count}
              </p>
              <p className={cn("text-sm", config.textColor)}>
                {formatCurrency(bucket.amount)}
              </p>
              
              {/* Progress bar */}
              <div className="mt-3 h-2 bg-white/50 rounded-full overflow-hidden">
                <div 
                  className={cn("h-full rounded-full transition-all duration-500", config.color)}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Warning banner for 90+ days */}
      {buckets['90+'].count > 0 && (
        <div 
          className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md flex items-center justify-between"
          data-testid="timely-filing-warning"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <div>
              <p className="font-semibold text-red-800">Timely Filing Risk</p>
              <p className="text-sm text-red-600">
                {buckets['90+'].count} cases are over 90 days old and may be at risk of exceeding timely filing limits.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onSelectBucket('90+')}
            className="border-red-300 text-red-700 hover:bg-red-100"
            data-testid="view-at-risk-btn"
          >
            View At-Risk Cases
          </Button>
        </div>
      )}
    </section>
  );
};
