import { useState } from 'react';

export function AdminImageUpload({token, folder, onUploaded}: {
  token: string; folder: 'gallery' | 'offers' | 'banners'; onUploaded: (url: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function upload(file: File) {
    setPending(true);
    setError('');
    try {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 12000000)
        throw new Error('Choose a JPEG, PNG or WebP under 12 MB.');
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      try {
        const ratio = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
        canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Image conversion unavailable.');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      } finally { bitmap.close(); }
      let image = canvas.toDataURL('image/webp', 0.84);
      if (image.length > 930000) image = canvas.toDataURL('image/webp', 0.68);
      if (!image.startsWith('data:image/webp;') || image.length > 930000)
        throw new Error('Use a smaller photo or a hosted URL.');
      const response = await fetch('/api/admin/media', {
        method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + token},
        body: JSON.stringify({folder,image})
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || 'Upload failed.');
      onUploaded(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally { setPending(false); }
  }
  return <div className="mt-2 text-xs">
    <label>Upload a public photo
      <input className="block max-w-full py-2" type="file" accept="image/png,image/jpeg,image/webp"
        disabled={pending} onChange={e => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (file) void upload(file);
        }} />
    </label>
    {pending && <span role="status">Optimizing and uploading…</span>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
