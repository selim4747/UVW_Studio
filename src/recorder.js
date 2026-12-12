import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export class VideoRecorder {
  constructor(canvas, onToast) {
    this.canvas = canvas;
    this.onToast = onToast;
    this.mediaRecorder = null;
    this.chunks = [];
    this.isRecording = false;
  }

  start() {
    if (this.isRecording) return false;
    if (typeof MediaRecorder === 'undefined' || !this.canvas.captureStream) {
      this.onToast('Bu cihazda doğrudan kayıt desteklenmiyor. "Temiz" modla ekran kaydı alabilirsin.');
      return false;
    }

    const candidates = [
      'video/mp4;codecs=avc1',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    try {
      const stream = this.canvas.captureStream(30);
      this.chunks = [];
      this.mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_500_000 })
        : new MediaRecorder(stream);

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.chunks.push(e.data);
      };

      this.mediaRecorder.onstop = async () => {
        const finalType = mimeType || 'video/webm';
        const ext = finalType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(this.chunks, { type: finalType });
        await this._saveBlob(blob, ext);
      };

      this.mediaRecorder.start(250);
      this.isRecording = true;
      return true;
    } catch (err) {
      console.error(err);
      this.onToast('Kayıt başlatılamadı. "Temiz" mod + telefon ekran kaydı kullanabilirsin.');
      return false;
    }
  }

  stop() {
    if (!this.isRecording || !this.mediaRecorder) return;
    this.isRecording = false;
    this.mediaRecorder.stop();
  }

  async _saveBlob(blob, ext) {
    const fileName = `evrengezer_${Date.now()}.${ext}`;

    if (Capacitor.isNativePlatform()) {
      try {
        const base64Data = await blobToBase64(blob);
        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents
        });
        this.onToast(`Video kaydedildi: Documents/${fileName}`);
        return;
      } catch (err) {
        console.error(err);
        this.onToast('APK dosya yazma hatası! Depolama iznini kontrol et.');
      }
    }

    // Web tarayici indirmesi
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    this.onToast(`Video indirildi: ${fileName}`);
  }
}
