import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

// 9:16 kayit cozunurlukleri (Composite 2D Canvas boyutu)
export const RECORD_RESOLUTIONS = {
  '720': { w: 720, h: 1280, bitrate: 5_000_000, label: '720×1280' },
  '1080': { w: 1080, h: 1920, bitrate: 8_000_000, label: '1080×1920' }
};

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

// canvas.captureStream() sadece WebGL canvas'ini yakalar. Altyazinin videoya girmesi icin
// her kare gizli bir Composite 2D canvas'ta birlestirilir ve MediaRecorder bu canvas'i kaydeder:
//   WebGL kare (9:16 cerceve alani) + altyazi katmani => composite canvas => captureStream
export class VideoRecorder {
  constructor(canvas, onToast) {
    this.canvas = canvas; // WebGL canvas
    this.onToast = onToast;
    this.mediaRecorder = null;
    this.chunks = [];
    this.isRecording = false;
    this.onStop = null;
    this.nativeFileName = null;
    this.nativeWriteQueue = Promise.resolve();
    this.nativeWriteError = null;
    this.nativeFileCreated = false;

    this.comp = document.createElement('canvas'); // DOM'a eklenmez (gizli)
    this.cctx = this.comp.getContext('2d');
    this.resKey = '720';
    this.cropProvider = null; // () => { x, y, w, h } (0..1 oranlar, WebGL canvas uzerinde)
    this.overlayDrawer = null; // (ctx, w, h) => void
    this.filterProvider = null; // () => CSS filter dizesi (v0.4: monokrom tema icin)
    this.audioProvider = null; // () => MediaStream | null (v0.8: ses motoru akisi)
    this._sizeComposite();
  }

  setResolution(key) {
    if (!RECORD_RESOLUTIONS[key]) return;
    this.resKey = key;
    if (!this.isRecording) this._sizeComposite();
  }

  setCropProvider(fn) {
    this.cropProvider = fn;
  }

  setOverlayDrawer(fn) {
    this.overlayDrawer = fn;
  }

  setFilterProvider(fn) {
    this.filterProvider = fn;
  }

  setAudioProvider(fn) {
    this.audioProvider = fn;
  }

  setOnStop(fn) {
    this.onStop = fn;
  }

  _sizeComposite() {
    const { w, h } = RECORD_RESOLUTIONS[this.resKey];
    if (this.comp.width !== w) this.comp.width = w;
    if (this.comp.height !== h) this.comp.height = h;
  }

  // Her render'dan HEMEN sonra cagrilmali (ayni dongu adiminda).
  captureFrame() {
    if (!this.isRecording) return;
    this._drawComposite();
  }

  _drawComposite() {
    const W = this.comp.width;
    const H = this.comp.height;
    const sw = this.canvas.width;
    const sh = this.canvas.height;
    if (!sw || !sh) return;

    let crop = this.cropProvider ? this.cropProvider() : null;
    if (!crop) {
      // Yedek: ortadan 9:16 "cover" kirpma
      const target = W / H;
      if (sw / sh > target) {
        const cw = (sh * target) / sw;
        crop = { x: (1 - cw) / 2, y: 0, w: cw, h: 1 };
      } else {
        const ch = (sw / target) / sh;
        crop = { x: 0, y: (1 - ch) / 2, w: 1, h: ch };
      }
    }

    const ctx = this.cctx;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    // Tema filtresi (Soluk Kul: grayscale + kontrast) sadece 3D kareye uygulanir, altyazıya degil.
    const filter = this.filterProvider ? this.filterProvider() : '';
    ctx.filter = filter || 'none';
    ctx.drawImage(this.canvas, crop.x * sw, crop.y * sh, crop.w * sw, crop.h * sh, 0, 0, W, H);
    ctx.filter = 'none';
    if (this.overlayDrawer) this.overlayDrawer(ctx, W, H);
  }

  start() {
    if (this.isRecording) return false;
    if (typeof MediaRecorder === 'undefined' || !this.comp.captureStream) {
      this.onToast('Bu cihazda doğrudan kayıt desteklenmiyor. "Temiz" modla ekran kaydı alabilirsin.');
      return false;
    }

    const audioStream = this.audioProvider ? this.audioProvider() : null;
    const candidates = audioStream
      ? [
          'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm'
        ]
      : ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const res = RECORD_RESOLUTIONS[this.resKey];

    try {
      this._sizeComposite();
      this._drawComposite(); // ilk kare bos olmasin

      const stream = this.comp.captureStream(30);
      if (audioStream) audioStream.getAudioTracks().forEach((track) => stream.addTrack(track));
      this.chunks = [];
      const native = Capacitor.isNativePlatform();
      this.nativeFileName = null;
      this.nativeWriteQueue = Promise.resolve();
      this.nativeWriteError = null;
      this.nativeFileCreated = false;
      this.mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: res.bitrate })
        : new MediaRecorder(stream);
      const actualType = this.mediaRecorder.mimeType || mimeType || 'video/webm';
      const ext = actualType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
      if (native) this.nativeFileName = `evrengezer_${Date.now()}.${ext}`;

      this.mediaRecorder.ondataavailable = (e) => {
        if (!e.data || e.data.size === 0) return;
        if (native) this._queueNativeChunk(e.data);
        else this.chunks.push(e.data);
      };

      this.mediaRecorder.onstop = async () => {
        this.isRecording = false;
        if (this.onStop) this.onStop();
        try {
          if (native) {
            await this.nativeWriteQueue;
            if (this.nativeWriteError) throw this.nativeWriteError;
            if (!this.nativeFileCreated) throw new Error('Kayıt dosyasına veri yazılamadı.');
            this.onToast(`Video kaydedildi: Documents/${this.nativeFileName}`);
          } else {
            const blob = new Blob(this.chunks, { type: actualType });
            if (!blob.size) throw new Error('Kayıt boş oluştu.');
            await this._saveBlob(blob, ext);
          }
        } catch (err) {
          console.error('Kayıt kaydetme hatası:', err);
          this.onToast('Kayıt kaydedilemedi. Daha kısa veya düşük çözünürlüklü kayıt deneyin.');
        } finally {
          this.chunks = [];
        }
      };

      // Android'de her bir saniyelik parça geldikçe dosyaya eklenir; tüm video bellekte tutulmaz.
      this.mediaRecorder.start(1000);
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

  _queueNativeChunk(blob) {
    this.nativeWriteQueue = this.nativeWriteQueue.then(async () => {
      if (this.nativeWriteError) return;
      try {
        const data = await blobToBase64(blob);
        if (!this.nativeFileCreated) {
          await Filesystem.writeFile({ path: this.nativeFileName, data, directory: Directory.Documents });
          this.nativeFileCreated = true;
        } else {
          await Filesystem.appendFile({ path: this.nativeFileName, data, directory: Directory.Documents });
        }
      } catch (err) {
        this.nativeWriteError = err;
        console.error('Parçalı video yazma hatası:', err);
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop();
      }
    });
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
