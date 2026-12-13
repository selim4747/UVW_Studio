import { MAX_PROPS, buildingInfo, propInfo } from './worldCatalog.js';
import { MAX_ROUTE_POINTS, normalizeControl } from './state.js';

export class MapEditor2D {
  constructor(canvas, state, onChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = state;
    this.onChange = onChange;

    this.tool = 'road'; // 'road' | 'building' | 'prop' | 'route' | 'erase'
    this.worldSize = 80; // -40 .. +40 metre
    this.dragStart = null;
    this.dragCurrent = null;

    this._bindEvents();
    this.resize();
  }

  setTool(tool) {
    this.tool = tool;
    this.dragStart = null;
    this.dragCurrent = null;
    this.render();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (rect.width === 0 || rect.height === 0) return;
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = rect.width;
    this.height = rect.height;
    this.scale = Math.min(this.width, this.height) / this.worldSize;
    this.originX = this.width / 2;
    this.originY = this.height / 2;
    this.render();
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = Math.round((sx - this.originX) / this.scale);
    const wz = Math.round((sy - this.originY) / this.scale);
    const half = this.worldSize / 2 - 2;
    return {
      x: Math.max(-half, Math.min(half, wx)),
      z: Math.max(-half, Math.min(half, wz))
    };
  }

  worldToScreen(wx, wz) {
    return {
      x: this.originX + wx * this.scale,
      y: this.originY + wz * this.scale
    };
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      const pt = this.screenToWorld(e.clientX, e.clientY);

      if (this.tool === 'road') {
        this.state.mapData.roadPoints.push({ x: pt.x, z: pt.z });
        this.onChange('Yol noktası eklendi');
        this.render();
      } else if (this.tool === 'building') {
        this.dragStart = pt;
        this.dragCurrent = pt;
        this.render();
      } else if (this.tool === 'prop') {
        this._placeProp(pt);
      } else if (this.tool === 'route') {
        this._addRoutePoint(pt);
      } else if (this.tool === 'erase') {
        this._eraseAt(pt);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.tool === 'building' && this.dragStart) {
        this.dragCurrent = this.screenToWorld(e.clientX, e.clientY);
        this.render();
      }
    });

    const finishDrag = () => {
      if (this.tool === 'building' && this.dragStart && this.dragCurrent) {
        const minX = Math.min(this.dragStart.x, this.dragCurrent.x);
        const minZ = Math.min(this.dragStart.z, this.dragCurrent.z);
        const w = Math.max(4, Math.abs(this.dragCurrent.x - this.dragStart.x));
        const d = Math.max(4, Math.abs(this.dragCurrent.z - this.dragStart.z));
        // Tek dokunusla varsayilan 7x7 bina yerlestir
        const finalW = Math.abs(this.dragCurrent.x - this.dragStart.x) < 2 ? 7 : w;
        const finalD = Math.abs(this.dragCurrent.z - this.dragStart.z) < 2 ? 7 : d;
        const finalX = Math.abs(this.dragCurrent.x - this.dragStart.x) < 2 ? this.dragStart.x - 3.5 : minX;
        const finalZ = Math.abs(this.dragCurrent.z - this.dragStart.z) < 2 ? this.dragStart.z - 3.5 : minZ;

        this.state.mapData.buildings.push({
          id: 'b_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          type: this.state.buildingType || 'apartment',
          x: finalX,
          z: finalZ,
          w: finalW,
          d: finalD,
          h: this.state.buildingHeight
        });
        this.dragStart = null;
        this.dragCurrent = null;
        this.onChange('Bina eklendi');
        this.render();
      }
    };

    this.canvas.addEventListener('pointerup', finishDrag);
    this.canvas.addEventListener('pointercancel', finishDrag);
  }

  // v0.5: yola en yakin nokta (obje donusu icin)
  _nearestRoad(pt) {
    const pts = this.state.mapData.roadPoints;
    let best = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const abx = b.x - a.x;
      const abz = b.z - a.z;
      const len2 = abx * abx + abz * abz;
      if (len2 < 0.01) continue;
      const t = Math.max(0, Math.min(1, ((pt.x - a.x) * abx + (pt.z - a.z) * abz) / len2));
      const qx = a.x + abx * t;
      const qz = a.z + abz * t;
      const d = Math.hypot(qx - pt.x, qz - pt.z);
      if (!best || d < best.d) best = { d, qx, qz, ang: Math.atan2(abx, abz) };
    }
    return best;
  }

  // v0.6: secili karakterin kendi rotasina nokta ekler
  _routeOf(charId, create = false) {
    const controls = this.state.charControls || (this.state.charControls = {});
    if (!controls[charId] && create) controls[charId] = normalizeControl({});
    return controls[charId] ? controls[charId].route : null;
  }

  _addRoutePoint(pt) {
    const id = this.state.routeCharId;
    if (!id) {
      this.onChange('Önce bir karakter seç');
      return;
    }
    const route = this._routeOf(id, true);
    if (route.length >= MAX_ROUTE_POINTS) {
      this.onChange(`Rota en fazla ${MAX_ROUTE_POINTS} nokta olabilir`);
      return;
    }
    route.push({ x: pt.x, z: pt.z });
    this.onChange(route.length === 1 ? 'Rota başladı (en az 2 nokta gerekir)' : `Rota noktası ${route.length}`);
    this.render();
  }

  _placeProp(pt) {
    const props = this.state.mapData.props || (this.state.mapData.props = []);
    if (props.length >= MAX_PROPS) {
      this.onChange(`Obje sınırı doldu (${MAX_PROPS})`);
      return;
    }
    const type = this.state.propType || 'tree';
    const info = propInfo(type);
    const road = this._nearestRoad(pt);
    let rot = 0;
    if (road && road.d <= 14) {
      if (info.align === 'face') rot = Math.atan2(road.qx - pt.x, road.qz - pt.z);
      else if (info.align === 'parallel') rot = road.ang;
    }
    props.push({
      id: 'p_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      type,
      x: pt.x,
      z: pt.z,
      rot: Math.round(rot * 100) / 100
    });
    this.onChange(`${info.label} eklendi`);
    this.render();
  }

  _eraseAt(pt) {
    const { buildings, roadPoints } = this.state.mapData;
    const props = this.state.mapData.props || [];

    // Once obje kontrolu (en yakin, 2.2 m icinde)
    let pIdx = -1;
    let pDist = 2.2;
    props.forEach((p, idx) => {
      const d = Math.hypot(p.x - pt.x, p.z - pt.z);
      if (d < pDist) {
        pDist = d;
        pIdx = idx;
      }
    });
    if (pIdx !== -1) {
      props.splice(pIdx, 1);
      this.onChange('Obje silindi');
      this.render();
      return;
    }

    // Sonra bina kontrolu
    for (let i = buildings.length - 1; i >= 0; i--) {
      const b = buildings[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.z >= b.z && pt.z <= b.z + b.d) {
        buildings.splice(i, 1);
        this.onChange('Bina silindi');
        this.render();
        return;
      }
    }

    // Karakter rotalarindaki noktalar (v0.6)
    const controls = this.state.charControls || {};
    for (const [cid, ctl] of Object.entries(controls)) {
      const idx = ctl.route.findIndex((rp) => Math.hypot(rp.x - pt.x, rp.z - pt.z) < 2.5);
      if (idx !== -1) {
        ctl.route.splice(idx, 1);
        this.onChange('Rota noktası silindi');
        this.render();
        return;
      }
    }

    // Sonra en yakin yol noktasi
    let nearestIdx = -1;
    let nearestDist = 4.5;
    roadPoints.forEach((rp, idx) => {
      const dist = Math.hypot(rp.x - pt.x, rp.z - pt.z);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = idx;
      }
    });

    if (nearestIdx !== -1) {
      roadPoints.splice(nearestIdx, 1);
      this.onChange('Yol noktası silindi');
      this.render();
    }
  }

  render() {
    if (!this.width || !this.height) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Izgara
    const half = this.worldSize / 2;
    ctx.lineWidth = 1;
    for (let g = -half; g <= half; g += 4) {
      const isAxis = g === 0;
      ctx.strokeStyle = isAxis ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.05)';
      const p1 = this.worldToScreen(g, -half);
      const p2 = this.worldToScreen(g, half);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const h1 = this.worldToScreen(-half, g);
      const h2 = this.worldToScreen(half, g);
      ctx.beginPath();
      ctx.moveTo(h1.x, h1.y);
      ctx.lineTo(h2.x, h2.y);
      ctx.stroke();
    }

    // Binalar
    for (const b of this.state.mapData.buildings) {
      const topLeft = this.worldToScreen(b.x, b.z);
      const sw = b.w * this.scale;
      const sd = b.d * this.scale;

      const info = buildingInfo(b.type);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = info.color;
      ctx.fillRect(topLeft.x, topLeft.y, sw, sd);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(topLeft.x, topLeft.y, sw, sd);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${info.icon} ${b.h}m`, topLeft.x + sw / 2, topLeft.y + sd / 2);
    }

    // Suruklenen yeni bina onizlemesi
    if (this.tool === 'building' && this.dragStart && this.dragCurrent) {
      const minX = Math.min(this.dragStart.x, this.dragCurrent.x);
      const minZ = Math.min(this.dragStart.z, this.dragCurrent.z);
      const w = Math.max(4, Math.abs(this.dragCurrent.x - this.dragStart.x));
      const d = Math.max(4, Math.abs(this.dragCurrent.z - this.dragStart.z));
      const tl = this.worldToScreen(minX, minZ);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.fillRect(tl.x, tl.y, w * this.scale, d * this.scale);
      ctx.strokeRect(tl.x, tl.y, w * this.scale, d * this.scale);
      ctx.setLineDash([]);
    }

    // Yol cizgisi ve noktalari
    const pts = this.state.mapData.roadPoints;
    if (pts.length >= 2) {
      // Asfalt genisligi
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.95)';
      ctx.lineWidth = Math.max(8, this.state.mapData.streetWidth * this.scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const sp = this.worldToScreen(p.x, p.z);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Orta serit cizgisi
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Karakter rotalari (v0.6): karakterin ust rengiyle kesikli cizgi
    const controls = this.state.charControls || {};
    for (const c of this.state.characters || []) {
      const route = controls[c.id] && controls[c.id].route;
      if (!route || route.length === 0) continue;
      const color = c.appearance.topColor.length === 7 ? c.appearance.topColor : '#38bdf8';
      const lit = '#' + color.slice(1).replace(/../g, (h) => Math.min(255, parseInt(h, 16) + 90).toString(16).padStart(2, '0'));
      ctx.strokeStyle = lit;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      route.forEach((p, i) => {
        const sp = this.worldToScreen(p.x, p.z);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      route.forEach((p, i) => {
        const sp = this.worldToScreen(p.x, p.z);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = lit;
        ctx.fill();
        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0b0e14';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), sp.x, sp.y);
      });
      const first = this.worldToScreen(route[0].x, route[0].z);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(c.name, first.x + 9, first.y - 9);
    }

    // Sokak objeleri (v0.5)
    for (const p of this.state.mapData.props || []) {
      const sp = this.worldToScreen(p.x, p.z);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(propInfo(p.type).icon, sp.x, sp.y + 1);
    }

    // Yol dugumleri
    pts.forEach((p, idx) => {
      const sp = this.worldToScreen(p.x, p.z);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#22c55e' : (idx === pts.length - 1 ? '#ef4444' : '#38bdf8');
      ctx.fill();
      ctx.strokeStyle = '#0b0e14';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0b0e14';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), sp.x, sp.y);
    });
  }
}
