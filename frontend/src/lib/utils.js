import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyDetailed(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateShort(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getDaysSince(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

export function getAgingBucket(dateString) {
  const days = getDaysSince(dateString);
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  if (days <= 90) return '61-90';
  return '90+';
}

export function getAgingColor(bucket) {
  switch (bucket) {
    case '0-30':
      return 'green';
    case '31-60':
      return 'yellow';
    case '61-90':
      return 'orange';
    case '90+':
      return 'red';
    default:
      return 'gray';
  }
}

export function getStatusLabel(status) {
  const labels = {
    'INITIAL_DENIAL': 'Initial Denial',
    'REBILL_DENIED': 'Rebill Denied',
    'DENIED_REBILLED': 'Denied - Rebilled',
    'REBILL_PAID': 'Rebill Paid',
    'APPEALING': 'Appealing',
    'RESOLVED': 'Resolved',
    'MULTIPLE_DENIALS': 'Multiple Denials',
    'WRITTEN_OFF': 'Written Off',
    'DUPLICATE': 'Duplicate',
    'FOLLOWING_UP': 'Following Up',
  };
  return labels[status] || status;
}

export function getStatusColor(status) {
  const colors = {
    'INITIAL_DENIAL': 'bg-red-100 text-red-800',
    'REBILL_DENIED': 'bg-orange-100 text-orange-800',
    'DENIED_REBILLED': 'bg-blue-100 text-blue-800',
    'REBILL_PAID': 'bg-green-100 text-green-800',
    'APPEALING': 'bg-purple-100 text-purple-800',
    'RESOLVED': 'bg-emerald-100 text-emerald-800',
    'MULTIPLE_DENIALS': 'bg-rose-100 text-rose-800',
    'WRITTEN_OFF': 'bg-gray-100 text-gray-800',
    'DUPLICATE': 'bg-yellow-100 text-yellow-800',
    'FOLLOWING_UP': 'bg-indigo-100 text-indigo-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function groupDenialsByPatient(denials) {
  const grouped = {};
  
  denials.forEach(denial => {
    const patientName = denial.patient_name;
    if (!grouped[patientName]) {
      grouped[patientName] = {
        patient_name: patientName,
        denials: [],
        totalDenied: 0,
        totalRecovered: 0,
        totalOutstanding: 0,
        caseCount: 0,
        hasUrgent: false,
      };
    }
    
    grouped[patientName].denials.push(denial);
    grouped[patientName].totalDenied += denial.denied_amount;
    grouped[patientName].totalRecovered += denial.recovered_amount;
    grouped[patientName].totalOutstanding += denial.outstanding_amount;
    grouped[patientName].caseCount += 1;
    
    if (denial.is_urgent) {
      grouped[patientName].hasUrgent = true;
    }
  });
  
  // Sort denials within each patient by date
  Object.values(grouped).forEach(group => {
    group.denials.sort((a, b) => new Date(b.denial_date) - new Date(a.denial_date));
    group.recoveryRate = group.totalDenied > 0 
      ? Math.round((group.totalRecovered / group.totalDenied) * 100) 
      : 0;
  });
  
  return Object.values(grouped);
}

export function groupDenialsByYearMonth(denials) {
  const grouped = {};
  
  denials.forEach(denial => {
    const date = new Date(denial.service_date);
    const year = date.getFullYear();
    const month = date.toLocaleString('default', { month: 'long' });
    const key = `${year}-${month}`;
    
    if (!grouped[year]) {
      grouped[year] = {
        year,
        months: {},
        totalDenied: 0,
        totalRecovered: 0,
      };
    }
    
    if (!grouped[year].months[month]) {
      grouped[year].months[month] = {
        month,
        denials: [],
        totalDenied: 0,
        totalRecovered: 0,
      };
    }
    
    grouped[year].months[month].denials.push(denial);
    grouped[year].months[month].totalDenied += denial.denied_amount;
    grouped[year].months[month].totalRecovered += denial.recovered_amount;
    grouped[year].totalDenied += denial.denied_amount;
    grouped[year].totalRecovered += denial.recovered_amount;
  });
  
  return grouped;
}
