const byId = (id) => document.getElementById(id);

function parseNumber(value) {
  const normalized = String(value).trim().replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return 'Ошибка вычисления';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e-4 && abs < 1e6) return value.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
  return value.toExponential(6);
}

function logFactorial(n) {
  let result = 0;
  for (let i = 2; i <= n; i += 1) {
    result += Math.log(i);
  }
  return result;
}

function bernoulliProbability(n, k, p) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) return NaN;
  if (p < 0 || p > 1) return NaN;

  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;

  const q = 1 - p;
  const logC = logFactorial(n) - logFactorial(k) - logFactorial(n - k);
  const logP = logC + k * Math.log(p) + (n - k) * Math.log(q);
  return Math.exp(logP);
}

function laplaceLocalProbability(n, k, p) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n <= 0 || k < 0 || k > n) return { value: NaN, note: '' };
  if (p <= 0 || p >= 1) return { value: NaN, note: '' };

  const q = 1 - p;
  const npq = n * p * q;
  if (npq <= 0) return { value: NaN, note: '' };

  const x = (k - n * p) / Math.sqrt(npq);
  const phi = (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-(x * x) / 2);
  const value = phi / Math.sqrt(npq);

  let note = '';
  if (npq < 10) {
    note = 'Внимание: npq < 10, приближение Лапласа может быть неточным.';
  }

  return { value, note };
}

function poissonProbability(k, lambda) {
  if (!Number.isInteger(k) || k < 0 || lambda < 0) return NaN;
  if (lambda === 0) return k === 0 ? 1 : 0;

  const logP = -lambda + k * Math.log(lambda) - logFactorial(k);
  return Math.exp(logP);
}

function setText(el, text, className = '') {
  el.textContent = text;
  el.className = className ? `result ${className}` : 'result';
}

function createDistRow(x = '', p = '') {
  const tr = document.createElement('tr');

  const tdX = document.createElement('td');
  const xInput = document.createElement('input');
  xInput.type = 'text';
  xInput.value = x;
  xInput.placeholder = 'например, 2';
  tdX.appendChild(xInput);

  const tdP = document.createElement('td');
  const pInput = document.createElement('input');
  pInput.type = 'text';
  pInput.value = p;
  pInput.placeholder = 'например, 0.25';
  tdP.appendChild(pInput);

  const tdAction = document.createElement('td');
  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.textContent = 'Удалить';
  removeBtn.className = 'remove-btn';
  removeBtn.addEventListener('click', () => {
    tr.remove();
    ensureMinimumRows();
  });
  tdAction.appendChild(removeBtn);

  tr.appendChild(tdX);
  tr.appendChild(tdP);
  tr.appendChild(tdAction);

  return tr;
}

function ensureMinimumRows() {
  const body = byId('dist-body');
  if (body.children.length === 0) {
    body.appendChild(createDistRow('', ''));
  }
}

function initDistributionRows() {
  const body = byId('dist-body');
  body.appendChild(createDistRow('0', '0.2'));
  body.appendChild(createDistRow('1', '0.5'));
  body.appendChild(createDistRow('2', '0.3'));
}

byId('b-calc').addEventListener('click', () => {
  const n = parseNumber(byId('b-n').value);
  const k = parseNumber(byId('b-k').value);
  const p = parseNumber(byId('b-p').value);

  const value = bernoulliProbability(n, k, p);
  if (!Number.isFinite(value)) {
    setText(byId('b-result'), 'Проверьте ввод: n >= 0, 0 <= k <= n, 0 <= p <= 1.', 'note-warn');
    return;
  }

  setText(byId('b-result'), `P(X = ${k}) = ${formatNumber(value)}`);
});

byId('l-calc').addEventListener('click', () => {
  const n = parseNumber(byId('l-n').value);
  const k = parseNumber(byId('l-k').value);
  const p = parseNumber(byId('l-p').value);

  const { value, note } = laplaceLocalProbability(n, k, p);
  if (!Number.isFinite(value)) {
    setText(byId('l-result'), 'Проверьте ввод: n > 0, 0 <= k <= n, 0 < p < 1.', 'note-warn');
    return;
  }

  const resultText = `P(X = ${k}) ≈ ${formatNumber(value)}${note ? ` | ${note}` : ''}`;
  setText(byId('l-result'), resultText, note ? 'note-warn' : '');
});

byId('p-calc').addEventListener('click', () => {
  const k = parseNumber(byId('p-k').value);
  const lambda = parseNumber(byId('p-lambda').value);

  const value = poissonProbability(k, lambda);
  if (!Number.isFinite(value)) {
    setText(byId('p-result'), 'Проверьте ввод: k >= 0 (целое), λ >= 0.', 'note-warn');
    return;
  }

  setText(byId('p-result'), `P(X = ${k}) = ${formatNumber(value)}`);
});

byId('add-row').addEventListener('click', () => {
  byId('dist-body').appendChild(createDistRow('', ''));
});

byId('calc-dist').addEventListener('click', () => {
  const rows = Array.from(byId('dist-body').querySelectorAll('tr'));
  const values = [];

  for (const row of rows) {
    const [xInput, pInput] = row.querySelectorAll('input');
    const x = parseNumber(xInput.value);
    const p = parseNumber(pInput.value);

    if (!Number.isFinite(x) || !Number.isFinite(p) || p < 0 || p > 1) {
      byId('dist-sum').textContent = 'Сумма вероятностей: ошибка ввода (проверьте x_i и p_i).';
      byId('dist-math').textContent = 'Математическое ожидание M(X): —';
      byId('dist-std').textContent = 'Среднеквадратическое отклонение σ(X): —';
      return;
    }

    values.push({ x, p });
  }

  const sumP = values.reduce((acc, item) => acc + item.p, 0);
  const mean = values.reduce((acc, item) => acc + item.x * item.p, 0);
  const variance = values.reduce((acc, item) => acc + (item.x - mean) ** 2 * item.p, 0);
  const std = Math.sqrt(Math.max(variance, 0));

  const isNormalized = Math.abs(sumP - 1) <= 1e-6;

  byId('dist-sum').textContent = `Сумма вероятностей: ${formatNumber(sumP)}${isNormalized ? ' (норма)' : ' (должна быть равна 1)'}`;
  byId('dist-math').textContent = `Математическое ожидание M(X): ${formatNumber(mean)}`;
  byId('dist-std').textContent = `Среднеквадратическое отклонение σ(X): ${formatNumber(std)}`;

  byId('dist-sum').className = isNormalized ? 'note-good' : 'note-warn';
});

initDistributionRows();
