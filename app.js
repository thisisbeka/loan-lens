'use strict';

const $ = id => document.getElementById(id);
const format = new Intl.NumberFormat('ru',{minimumFractionDigits:2,maximumFractionDigits:2});
const money = n => format.format(n/100) + ' ₽';
let actual;

function plot(id, result, period) {
  const d = result.schedule.map(({month,balance}) =>
    'L' + month / period * 600 + ' ' + (142 - 139 * balance / result.principal)).join(' ');
  $(id).setAttribute('d', 'M0 3 ' + d + ' L600 142');
}

function table() {
  $('rows').replaceChildren();
  const annual = $('group').value === 'year';
  $('period').textContent = annual ? 'Год' : 'Месяц';
  const rows = annual ? years(actual.schedule) : actual.schedule;
  for (const row of rows) {
    const tr = document.createElement('tr');
    for (const key of ['month','paid','debt','fee','added','balance']) {
      const cell = document.createElement('td');
      cell.textContent = key === 'month' ? row[key] : format.format(row[key]/100);
      tr.append(cell);
    }
    $('rows').append(tr);
  }
}

function render() {
  try {
    const terms = {
      principal:fixed($('principal').value), rate:fixed($('rate').value),
      months:$('months').valueAsNumber
    };
    const base = calculate(terms);
    const extra = fixed($('extra').value || 0);
    const lump = fixed($('lump').value || 0);
    $('at').disabled = lump === 0;
    const at = lump ? $('at').valueAsNumber : 1;
    actual = calculate({...terms,extra,lump,at});
    const duration = actual.schedule.length;
    const saved = base.schedule.length - duration;
    $('regular').textContent = money(actual.payment);
    $('saving').textContent = money(base.interest - actual.interest);
    $('duration').textContent = 'До закрытия · ' + duration + ' мес.';
    $('early').textContent = saved ? 'Раньше на ' + saved + ' мес.' : 'Срок без изменений';
    $('total').textContent = money(actual.total);
    $('interest').textContent = money(actual.interest);
    $('added').textContent = money(actual.prepaid);
    $('middle').textContent = terms.months > 1 ? Math.floor(terms.months/2) + ' мес.' : '';
    $('end').textContent = terms.months + ' мес.';
    $('note').textContent = at > duration ? 'К месяцу разового взноса кредит уже погашен.' : '';
    plot('standard',base,terms.months);
    plot('actual',actual,terms.months);
    table();
    $('error').textContent = '';
    $('result').hidden = $('schedule').hidden = false;
  } catch (error) {
    $('result').hidden = $('schedule').hidden = true;
    $('error').textContent = error.message;
  }
}
const form = document.querySelector('form');
form.onsubmit = event => event.preventDefault();
form.oninput = render;
$('group').onchange = table;
$('demo').onclick = () => { form.reset(); render(); };
$('zero').onclick = () => { $('extra').value = $('lump').value = '0'; render(); };
$('download').onclick = () => {
  const link = document.createElement('a');
  link.download = 'payments.csv';
  link.href = URL.createObjectURL(new Blob(['\uFEFF',csv(actual.schedule)],{type:'text/csv;charset=utf-8'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
};
render();
