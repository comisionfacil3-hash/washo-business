// frontend/src/components/common/ExportButton.jsx
import { useState } from 'react';
import { exportToExcel, exportToPDF } from '../../services/analytics.service';

export default function ExportButton({ 
  type = 'excel', // 'excel' o 'pdf'
  period = '30d',
  className = '',
  label = null 
}) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    try {
      setExporting(true);
      
      if (type === 'excel') {
        await exportToExcel();
      } else if (type === 'pdf') {
        await exportToPDF(period);
      }
      
    } catch (error) {
      console.error('Export error:', error);
      alert('Error al exportar: ' + (error.response?.data?.error || error.message));
    } finally {
      setExporting(false);
    }
  };

  const defaultClassName = type === 'excel'
    ? 'px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-lg font-semibold hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 shadow-lg transition-all'
    : 'px-4 py-2 bg-gradient-to-r from-red-600 to-red-500 text-white rounded-lg font-semibold hover:from-red-700 hover:to-red-600 disabled:opacity-50 shadow-lg transition-all';

  const icon = type === 'excel' ? '📊' : '📄';
  const defaultLabel = type === 'excel' ? 'Exportar Excel' : 'Exportar PDF';

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className={className || defaultClassName}
    >
      {exporting ? '⏳' : icon} {label || defaultLabel}
    </button>
  );
}