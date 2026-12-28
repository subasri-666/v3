export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '/images/obsidian-silk-saree.jpg';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/')) return url;
  if (url.startsWith('/static/')) {
    const mediaBase = import.meta.env.VITE_MEDIA_BASE_URL || '';
    return `${mediaBase}${url}`;
  }
  return url;
}

export function getStatusBadgeStyle(status: string): string {
  switch (status.toLowerCase()) {
    case 'delivered':
    case 'paid':
    case 'paid_mock_dev':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'shipped':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'confirmed':
    case 'processing':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'cancelled':
    case 'failed':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'refunded':
    case 'refund_pending':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

export function formatStatusLabel(status: string): string {
  if (status === 'paid_mock_dev') return 'Paid (Dev Mock)';
  if (status === 'cod_pending') return 'COD Pending';
  if (status === 'refund_pending') return 'Refund Pending';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getWhatsAppUrl(phone: string, message: string): string {
  const cleaned = (phone || '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  if (!cleaned) return '';
  return `https://wa.me/${cleaned}?text=${encoded}`;
}
