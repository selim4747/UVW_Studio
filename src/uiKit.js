// EvrenGezer Studio v1.0 - Hikaye sekmesi icin kucuk arayuz yardimcilari

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function field(label, control) {
  const wrap = el('label', 'st-field');
  wrap.appendChild(el('span', 'st-label', label));
  wrap.appendChild(control);
  return wrap;
}

export function numberInput(value, { min, max, step }, onChange) {
  const input = document.createElement('input');
  input.type = 'number';
  input.inputMode = 'decimal';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('change', () => onChange(Number(input.value)));
  return input;
}

export function textInput(value, { maxLength = 40, placeholder = '' } = {}, onInput) {
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = maxLength;
  input.placeholder = placeholder;
  input.value = value;
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

export function selectInput(options, value, onChange) {
  const sel = document.createElement('select');
  options.forEach(([val, label]) => {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    sel.appendChild(opt);
  });
  sel.value = value;
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

// Etiket + deger + kaydirici satiri
export function sliderRow(label, { min, max, step, value, format }, onInput) {
  const row = el('div', 'ctl-row');
  const head = el('div', 'ctl-head');
  head.appendChild(el('span', 'ctl-label', label));
  const val = el('span', 'ctl-value', format(value));
  head.appendChild(val);
  const range = document.createElement('input');
  range.type = 'range';
  range.min = String(min);
  range.max = String(max);
  range.step = String(step);
  range.value = String(value);
  range.addEventListener('input', () => {
    const v = Number(range.value);
    val.textContent = format(v);
    onInput(v);
  });
  row.append(head, range);
  return row;
}

export function checkRow(label, checked, onChange) {
  const wrap = el('label', 'st-check');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  wrap.append(input, el('span', undefined, label));
  return wrap;
}
