// EvrenGezer Studio v0.5 - Bina tipleri ve sokak objesi katalogu (2D editor, 3D dunya ve state ortak kullanir)

export const BUILDING_TYPES = [
  { id: 'apartment', label: 'Apartman', icon: '🏢', color: '#475569' },
  { id: 'house', label: 'Ev', icon: '🏠', color: '#8a5d3b' },
  { id: 'shop', label: 'Dükkân', icon: '🏪', color: '#b45309' },
  { id: 'tower', label: 'Saat Kulesi', icon: '🕰️', color: '#6366f1' },
  { id: 'factory', label: 'Fabrika', icon: '🏭', color: '#991b1b' },
  { id: 'abandoned', label: 'Terk Edilmiş', icon: '🏚️', color: '#52525b' }
];

export const PROP_TYPES = [
  { id: 'tree', label: 'Ağaç', icon: '🌳', align: 'none' },
  { id: 'bench', label: 'Bank', icon: '🛋️', align: 'face' },
  { id: 'hydrant', label: 'Musluk', icon: '🧯', align: 'none' },
  { id: 'mailbox', label: 'Posta K.', icon: '📮', align: 'face' },
  { id: 'bin', label: 'Çöp', icon: '🗑️', align: 'none' },
  { id: 'car', label: 'Araba', icon: '🚗', align: 'parallel' },
  { id: 'phonebooth', label: 'Telefon', icon: '☎️', align: 'face' },
  { id: 'billboard', label: 'Pano', icon: '🖼️', align: 'face' }
];

export const BUILDING_TYPE_IDS = BUILDING_TYPES.map((t) => t.id);
export const PROP_TYPE_IDS = PROP_TYPES.map((t) => t.id);
export const MAX_PROPS = 60;

export const buildingInfo = (id) => BUILDING_TYPES.find((t) => t.id === id) || BUILDING_TYPES[0];
export const propInfo = (id) => PROP_TYPES.find((t) => t.id === id) || PROP_TYPES[0];
