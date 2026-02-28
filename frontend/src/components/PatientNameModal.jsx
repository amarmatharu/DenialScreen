import { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';

export const PatientNameModal = ({ open, denial, onClose, onSave }) => {
  const [patientName, setPatientName] = useState('');
  
  useEffect(() => {
    if (denial) {
      setPatientName(denial.patient_name === 'UNKNOWN' || denial.patient_name === 'MEMBER' 
        ? '' 
        : denial.patient_name);
    }
  }, [denial]);
  
  const handleSave = () => {
    if (patientName.trim() && denial) {
      onSave(denial.id, patientName.trim());
    }
  };

  if (!denial) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]" data-testid="patient-name-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Identify Patient
          </DialogTitle>
          <DialogDescription>
            Enter the correct patient name for this denial case. This will update the denial, 
            associated claim, and line items on that claim.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="patient-name">Patient Name</Label>
            <Input
              id="patient-name"
              placeholder="Enter patient name..."
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              data-testid="patient-name-input"
            />
          </div>
          
          <div className="text-sm text-gray-500 bg-amber-50 p-3 rounded-md border border-amber-200">
            <p className="font-medium text-amber-800 mb-1">Note:</p>
            <p className="text-amber-700">
              This update will only affect this specific denial case ({denial.claim_number}). 
              Other UNKNOWN cases from different claims will not be affected.
            </p>
          </div>
          
          <div className="text-sm text-gray-600">
            <p><span className="font-medium">Claim:</span> {denial.claim_number}</p>
            <p><span className="font-medium">Member ID:</span> {denial.member_id}</p>
            <p><span className="font-medium">Payer:</span> {denial.payer}</p>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="patient-modal-cancel">
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!patientName.trim()}
            className="bg-[#2D3142] hover:bg-[#2D3142]/90"
            data-testid="patient-modal-save"
          >
            Save Patient Name
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
