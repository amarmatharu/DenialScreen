import { useState } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  AlertTriangle, 
  User,
  UserX
} from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/ui/collapsible';
import { 
  cn, 
  formatCurrency, 
  groupDenialsByYearMonth 
} from '../lib/utils';
import { DenialCard } from './DenialCard';

export const PatientCard = ({ 
  group, 
  selectedDenials, 
  onSelectDenial,
  onStatusUpdate,
  onFollowUpToggle,
  onAddNote,
  onIdentifyPatient,
  className 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isUnknown = ['UNKNOWN', 'MEMBER'].includes(group.patient_name.toUpperCase());
  
  const yearMonthGroups = groupDenialsByYearMonth(group.denials);
  
  return (
    <div 
      className={cn(
        "bg-white border border-gray-200 rounded-md overflow-hidden animate-fade-in-up",
        className
      )}
      data-testid={`patient-card-${group.patient_name.replace(/\s/g, '-').toLowerCase()}`}
    >
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <div 
            className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
            data-testid="patient-card-trigger"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isOpen ? (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                )}
                
                <div className="flex items-center gap-2">
                  {isUnknown ? (
                    <UserX className="w-5 h-5 text-amber-500" />
                  ) : (
                    <User className="w-5 h-5 text-gray-400" />
                  )}
                  <h3 
                    className="font-semibold text-[#1A1A1A]"
                    style={{ fontFamily: 'Manrope, sans-serif' }}
                  >
                    {group.patient_name}
                  </h3>
                </div>
                
                <Badge variant="secondary" className="ml-2">
                  {group.caseCount} {group.caseCount === 1 ? 'case' : 'cases'}
                </Badge>
                
                {group.hasUrgent && (
                  <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Urgent
                  </Badge>
                )}
                
                {isUnknown && (
                  <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                    Edits are per case
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center gap-6 text-sm">
                <div className="text-right">
                  <p className="text-gray-500">Denied</p>
                  <p className="font-semibold text-[#E11D48]">
                    {formatCurrency(group.totalDenied)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-500">Recovered</p>
                  <p className="font-semibold text-emerald-600">
                    {formatCurrency(group.totalRecovered)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-500">Outstanding</p>
                  <p className="font-semibold text-[#1A1A1A]">
                    {formatCurrency(group.totalOutstanding)}
                  </p>
                </div>
                <div className="text-right min-w-[60px]">
                  <p className="text-gray-500">Recovery</p>
                  <p className={cn(
                    "font-semibold",
                    group.recoveryRate >= 50 ? "text-emerald-600" : "text-amber-600"
                  )}>
                    {group.recoveryRate}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="border-t border-gray-100">
            {Object.entries(yearMonthGroups)
              .sort(([a], [b]) => Number(b) - Number(a))
              .map(([year, yearData]) => (
                <YearGroup
                  key={year}
                  year={year}
                  data={yearData}
                  selectedDenials={selectedDenials}
                  onSelectDenial={onSelectDenial}
                  onStatusUpdate={onStatusUpdate}
                  onFollowUpToggle={onFollowUpToggle}
                  onAddNote={onAddNote}
                  onIdentifyPatient={onIdentifyPatient}
                  isUnknownPatient={isUnknown}
                />
              ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

const YearGroup = ({ 
  year, 
  data, 
  selectedDenials, 
  onSelectDenial,
  onStatusUpdate,
  onFollowUpToggle,
  onAddNote,
  onIdentifyPatient,
  isUnknownPatient
}) => {
  const [isOpen, setIsOpen] = useState(true);
  
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isOpen ? (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-400" />
              )}
              <span className="font-medium text-gray-700">{year}</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>Denied: {formatCurrency(data.totalDenied)}</span>
              <span>Recovered: {formatCurrency(data.totalRecovered)}</span>
            </div>
          </div>
        </div>
      </CollapsibleTrigger>
      
      <CollapsibleContent>
        {Object.entries(data.months)
          .sort(([a], [b]) => {
            const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                           'July', 'August', 'September', 'October', 'November', 'December'];
            return months.indexOf(b) - months.indexOf(a);
          })
          .map(([month, monthData]) => (
            <MonthGroup
              key={`${year}-${month}`}
              month={month}
              data={monthData}
              selectedDenials={selectedDenials}
              onSelectDenial={onSelectDenial}
              onStatusUpdate={onStatusUpdate}
              onFollowUpToggle={onFollowUpToggle}
              onAddNote={onAddNote}
              onIdentifyPatient={onIdentifyPatient}
              isUnknownPatient={isUnknownPatient}
            />
          ))}
      </CollapsibleContent>
    </Collapsible>
  );
};

const MonthGroup = ({ 
  month, 
  data, 
  selectedDenials, 
  onSelectDenial,
  onStatusUpdate,
  onFollowUpToggle,
  onAddNote,
  onIdentifyPatient,
  isUnknownPatient
}) => {
  const [isOpen, setIsOpen] = useState(true);
  
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <div className="px-6 py-2 bg-white border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isOpen ? (
                <ChevronDown className="w-3 h-3 text-gray-400" />
              ) : (
                <ChevronRight className="w-3 h-3 text-gray-400" />
              )}
              <span className="text-sm font-medium text-gray-600">{month}</span>
              <Badge variant="outline" className="text-xs">
                {data.denials.length}
              </Badge>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span>{formatCurrency(data.totalDenied)}</span>
              <span className="text-emerald-600">{formatCurrency(data.totalRecovered)}</span>
            </div>
          </div>
        </div>
      </CollapsibleTrigger>
      
      <CollapsibleContent>
        <div className="px-4 py-2 space-y-3">
          {data.denials.map(denial => (
            <DenialCard
              key={denial.id}
              denial={denial}
              isSelected={selectedDenials.has(denial.id)}
              onSelect={() => onSelectDenial(denial.id)}
              onStatusUpdate={onStatusUpdate}
              onFollowUpToggle={onFollowUpToggle}
              onAddNote={onAddNote}
              onIdentifyPatient={onIdentifyPatient}
              showIdentifyPatient={isUnknownPatient}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};
