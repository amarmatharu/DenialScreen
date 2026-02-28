import { useState } from 'react';
import { 
  ChevronDown, 
  ChevronRight,
  Clock,
  FileText,
  AlertTriangle,
  Copy,
  ExternalLink,
  MessageSquare,
  User,
  Plus
} from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Textarea } from '../components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/ui/collapsible';
import { Separator } from '../components/ui/separator';
import { 
  cn, 
  formatCurrency, 
  formatCurrencyDetailed,
  formatDate,
  formatDateShort,
  getDaysSince,
  getAgingBucket,
  getAgingColor,
  getStatusLabel,
  getStatusColor
} from '../lib/utils';

const STATUSES = [
  'INITIAL_DENIAL',
  'REBILL_DENIED', 
  'DENIED_REBILLED',
  'REBILL_PAID',
  'APPEALING',
  'RESOLVED',
  'MULTIPLE_DENIALS',
  'WRITTEN_OFF',
  'DUPLICATE'
];

const AGING_BORDER_CLASSES = {
  green: 'border-l-4 border-l-emerald-500',
  yellow: 'border-l-4 border-l-amber-500',
  orange: 'border-l-4 border-l-orange-500',
  red: 'border-l-4 border-l-red-500',
};

export const DenialCard = ({ 
  denial,
  isSelected,
  onSelect,
  onStatusUpdate,
  onFollowUpToggle,
  onAddNote,
  onIdentifyPatient,
  showIdentifyPatient
}) => {
  const [showNotes, setShowNotes] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  
  const daysSinceDenial = getDaysSince(denial.denial_date);
  const agingBucket = getAgingBucket(denial.denial_date);
  const agingColor = getAgingColor(agingBucket);
  
  // Check for duplicate (same patient + same DOS in dataset)
  const isDuplicate = denial.status === 'DUPLICATE';
  
  const handleAddNote = () => {
    if (newNote.trim()) {
      onAddNote(denial.id, newNote);
      setNewNote('');
    }
  };

  return (
    <div 
      className={cn(
        "bg-white border border-gray-200 rounded-md transition-all duration-200 hover:border-gray-300 hover:shadow-sm",
        AGING_BORDER_CLASSES[agingColor]
      )}
      data-testid={`denial-card-${denial.id}`}
    >
      {/* Main card content */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Checkbox */}
          <Checkbox
            checked={isSelected}
            onCheckedChange={onSelect}
            className="mt-1"
            data-testid={`denial-checkbox-${denial.id}`}
          />
          
          {/* Main content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              {/* Left side - Info */}
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Status dropdown */}
                  <Select 
                    value={denial.status} 
                    onValueChange={(value) => onStatusUpdate(denial.id, value)}
                  >
                    <SelectTrigger 
                      className={cn("w-auto h-7 text-xs px-2", getStatusColor(denial.status))}
                      data-testid={`status-select-${denial.id}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map(status => (
                        <SelectItem key={status} value={status}>
                          {getStatusLabel(status)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {/* Aging badge */}
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "text-xs",
                      agingColor === 'red' && "border-red-300 text-red-700 bg-red-50",
                      agingColor === 'orange' && "border-orange-300 text-orange-700 bg-orange-50",
                      agingColor === 'yellow' && "border-amber-300 text-amber-700 bg-amber-50",
                      agingColor === 'green' && "border-emerald-300 text-emerald-700 bg-emerald-50"
                    )}
                  >
                    <Clock className="w-3 h-3 mr-1" />
                    {daysSinceDenial} days
                  </Badge>
                  
                  {/* Duplicate badge */}
                  {isDuplicate && (
                    <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 text-xs">
                      <Copy className="w-3 h-3 mr-1" />
                      Duplicate
                    </Badge>
                  )}
                  
                  {/* Urgent badge */}
                  {denial.is_urgent && (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Urgent
                    </Badge>
                  )}
                  
                  {/* Identify patient button */}
                  {showIdentifyPatient && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => onIdentifyPatient(denial)}
                      data-testid={`identify-patient-${denial.id}`}
                    >
                      <User className="w-3 h-3 mr-1" />
                      Identify Patient
                    </Button>
                  )}
                </div>
                
                {/* Details row */}
                <div className="mt-2 flex items-center gap-4 text-sm text-gray-600 flex-wrap">
                  <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                    {denial.member_id}
                  </span>
                  <span>Service: {formatDateShort(denial.service_date)}</span>
                  <span>Denied: {formatDateShort(denial.denial_date)}</span>
                  <span>{denial.provider}</span>
                  <span className="font-mono text-xs">{denial.units} units</span>
                  <span className="font-mono text-xs">NPI: {denial.npi}</span>
                </div>
                
                {/* Denial reason */}
                <div className="mt-2 p-2 bg-red-50 rounded text-sm">
                  <span className="font-semibold text-red-700">{denial.denial_reason_code}:</span>{' '}
                  <span className="text-red-600">{denial.denial_reason}</span>
                </div>
              </div>
              
              {/* Right side - Amount & Actions */}
              <div className="text-right flex-shrink-0">
                <p className="text-2xl font-bold text-[#E11D48]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {formatCurrencyDetailed(denial.billed_amount)}
                </p>
                <p className="text-xs text-gray-500">Claim: {denial.claim_number}</p>
                <p className="text-xs text-gray-500">{denial.payer}</p>
                
                {/* Follow-up toggle */}
                <div className="mt-2 flex items-center justify-end gap-2">
                  <span className="text-xs text-gray-500">
                    {denial.follow_up_initiated ? 'Following up' : 'Start follow-up'}
                  </span>
                  <Switch
                    checked={denial.follow_up_initiated}
                    onCheckedChange={(checked) => onFollowUpToggle(denial.id, checked)}
                    data-testid={`followup-toggle-${denial.id}`}
                  />
                </div>
              </div>
            </div>
            
            {/* Lifecycle timeline */}
            <div className="mt-4 pt-3 border-t border-gray-100">
              <p className="text-xs font-medium text-gray-500 mb-2">Claim Lifecycle</p>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {denial.lifecycle.map((stage, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div 
                      className={cn(
                        "px-2 py-1 rounded text-xs font-medium whitespace-nowrap",
                        stage.status === 'completed' && "bg-emerald-100 text-emerald-700",
                        stage.status === 'active' && "bg-blue-100 text-blue-700 animate-pulse",
                        stage.status === 'pending' && "bg-gray-100 text-gray-500"
                      )}
                    >
                      {stage.stage}
                      {stage.remittance_id && (
                        <button 
                          className="ml-1 text-blue-600 hover:underline"
                          onClick={() => console.log('Navigate to remittance:', stage.remittance_id)}
                          data-testid={`remittance-link-${stage.remittance_id}`}
                        >
                          <ExternalLink className="w-3 h-3 inline" />
                        </button>
                      )}
                    </div>
                    {idx < denial.lifecycle.length - 1 && (
                      <div className="w-4 h-0.5 bg-gray-300" />
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            {/* Notes section */}
            <Collapsible open={showNotes} onOpenChange={setShowNotes}>
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-7 text-xs text-gray-500"
                  data-testid={`toggle-notes-${denial.id}`}
                >
                  <MessageSquare className="w-3 h-3 mr-1" />
                  Notes ({denial.notes.length})
                  {showNotes ? <ChevronDown className="w-3 h-3 ml-1" /> : <ChevronRight className="w-3 h-3 ml-1" />}
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="mt-2 p-3 bg-gray-50 rounded-md">
                  {/* Existing notes */}
                  {denial.notes.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {denial.notes.map((note, idx) => (
                        <div key={note.id || idx} className="text-sm text-gray-700 p-2 bg-white rounded border border-gray-100">
                          <p>{note.text}</p>
                          <p className="text-xs text-gray-400 mt-1">{formatDate(note.created_at)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Add note */}
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Add a note..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="text-sm min-h-[60px]"
                      data-testid={`note-input-${denial.id}`}
                    />
                    <Button
                      size="sm"
                      onClick={handleAddNote}
                      disabled={!newNote.trim()}
                      className="bg-[#2D3142] hover:bg-[#2D3142]/90"
                      data-testid={`add-note-btn-${denial.id}`}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
            
            {/* Expandable details */}
            <Collapsible open={showDetails} onOpenChange={setShowDetails}>
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-1 h-7 text-xs text-gray-500"
                  data-testid={`toggle-details-${denial.id}`}
                >
                  <FileText className="w-3 h-3 mr-1" />
                  Details
                  {showDetails ? <ChevronDown className="w-3 h-3 ml-1" /> : <ChevronRight className="w-3 h-3 ml-1" />}
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="mt-2 p-3 bg-gray-50 rounded-md">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 text-xs">Service Code</p>
                      <p className="font-mono">{denial.service_code}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Billed Amount</p>
                      <p className="font-semibold">{formatCurrencyDetailed(denial.billed_amount)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Recovered</p>
                      <p className="font-semibold text-emerald-600">{formatCurrencyDetailed(denial.recovered_amount)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Outstanding</p>
                      <p className="font-semibold text-[#E11D48]">{formatCurrencyDetailed(denial.outstanding_amount)}</p>
                    </div>
                  </div>
                  
                  {/* Remittance link */}
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs text-gray-500 mb-1">Remittance</p>
                    <button 
                      className="text-sm text-blue-600 hover:underline font-medium"
                      onClick={() => console.log('Navigate to remittance:', denial.remittance_id)}
                      data-testid={`remittance-main-link-${denial.id}`}
                    >
                      {denial.remittance_id} - {formatDate(denial.remittance_date)}
                      <ExternalLink className="w-3 h-3 inline ml-1" />
                    </button>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
      </div>
    </div>
  );
};
