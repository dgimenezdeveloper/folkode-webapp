'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { getAccessToken } from '@/lib/auth/getAccessToken';
import { transactionService } from '@/services/transactions.service';
import { useToast } from '@/components/admin/Toast';

export function ExportReportsCsvButton({
  from,
  to,
}: {
  from?: string;
  to?: string;
}) {
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const token = getAccessToken(session);
  const { error } = useToast();

  const handleDownload = async () => {
    setLoading(true);
    try {
      const csv = await transactionService.exportReportsCsv(token, {
        from,
        to,
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reporte-finanzas-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error al exportar CSV:', err);
      error('No se pudo exportar el reporte a CSV');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={loading}
      className="btn btn-outline text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4" aria-hidden="true" />
      )}
      <span>Exportar CSV</span>
    </button>
  );
}
