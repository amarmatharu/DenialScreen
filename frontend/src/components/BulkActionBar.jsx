import { useState } from 'react';
import { X, FileCheck, AlertCircle, Trash2, Copy, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';

const BULK_ACTIONS = [
  { id: 'rebill', label: 'Rebill Selected', icon: FileCheck, color: 'text-blue-400' },
  { id: 'appeal', label: 'Appeal Selected', icon: AlertCircle, color: 'text-purple-400' },
  { id: 'writeoff', label: 'Write Off Selected', icon: Trash2, color: 'text-red-400' },
  { id: 'duplicate', label: 'Mark as Duplicate', icon: Copy, color: 'text-yellow-400' },
  { id: 'resolve', label: 'Mark as Resolved', icon: CheckCircle, color: 'text-emerald-400' },
];

export const BulkActionBar = ({ selectedCount, onAction, onClear }) => {
  const [confirmAction, setConfirmAction] = useState(null);
  
  const handleAction = (actionId) => {
    setConfirmAction(actionId);
  };
  
  const handleConfirm = () => {
    if (confirmAction) {
      onAction(confirmAction);
      setConfirmAction(null);
    }
  };
  
  const getActionLabel = (actionId) => {
    return BULK_ACTIONS.find(a => a.id === actionId)?.label || actionId;
  };

  return (
    <>
      <div 
        className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-[#1A1A1A] text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-4 z-50 animate-fade-in-up"
        data-testid="bulk-action-bar"
      >
        <span className="text-sm font-medium">
          {selectedCount} selected
        </span>
        
        <div className="h-6 w-px bg-gray-600" />
        
        <div className="flex items-center gap-2">
          {BULK_ACTIONS.map(action => (
            <Button
              key={action.id}
              variant="ghost"
              size="sm"
              className={`text-white hover:bg-white/10 ${action.color}`}
              onClick={() => handleAction(action.id)}
              data-testid={`bulk-action-${action.id}`}
            >
              <action.icon className="w-4 h-4 mr-1" />
              <span className="hidden md:inline">{action.label}</span>
            </Button>
          ))}
        </div>
        
        <div className="h-6 w-px bg-gray-600" />
        
        <Button
          variant="ghost"
          size="sm"
          className="text-gray-400 hover:text-white hover:bg-white/10"
          onClick={onClear}
          data-testid="bulk-action-clear"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Bulk Action</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {getActionLabel(confirmAction)?.toLowerCase()} {selectedCount} denial{selectedCount !== 1 ? 's' : ''}?
              This action will update all selected cases.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="bulk-action-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirm}
              className="bg-[#2D3142] hover:bg-[#2D3142]/90"
              data-testid="bulk-action-confirm"
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
