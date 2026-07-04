'use strict';

// Parse currency as kopecks and the nominal annual rate as basis points.
function fixed(text) {
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(String(text).trim());
  if (!match) throw Error('Введите неотрицательное число с точностью до сотых.');
  return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2,'0'));
}

function calculate({principal, rate, months, extra = 0, lump = 0, at = 1}) {
  if (![principal,rate,months,extra,lump,at].every(Number.isInteger)) throw Error('Проверьте числа и месяцы.');
  if (principal < 100000 || principal > 10000000000) throw Error('Сумма от 1 000 до 100 000 000 ₽.');
  if (rate < 0 || rate > 5000) throw Error('Годовая ставка от 0 до 50%.');
  if (months < 1 || months > 480) throw Error('Срок от 1 до 480 месяцев.');
  if (extra < 0 || lump < 0 || extra > 10000000000 || lump > 10000000000) {
    throw Error('Досрочные взносы от 0 до 100 000 000 ₽.');
  }
  if (lump && (at < 1 || at > months)) throw Error('Месяц разового взноса должен входить в срок кредита.');

  const r = rate / 120000;
  const payment = Math.round(r === 0 ? principal / months :
    principal * r / -Math.expm1(-months * Math.log1p(r)));
  const schedule = [];
  let balance = principal;
  let interest = 0;
  let prepaid = 0;
  for (let month = 1; month <= months && balance > 0; month++) {
    const fee = Math.round(balance * rate / 120000);
    const regular = month === months ? balance + fee : Math.min(payment,balance + fee);
    const added = Math.min(balance + fee - regular, extra + (month === at ? lump : 0));
    const paid = regular + added;
    const debt = paid - fee;
    balance -= debt;
    interest += fee;
    prepaid += added;
    schedule.push({month, paid, debt, fee, added, balance});
  }
  return {payment, principal, interest, prepaid, total:principal + interest, schedule};
}

function years(schedule) {
  const rows = [];
  for (const row of schedule) {
    if (row.month % 12 === 1) rows.push({month:rows.length+1, paid:0, debt:0, fee:0, added:0, balance:0});
    const summary = rows.at(-1);
    for (const key of ['paid','debt','fee','added']) summary[key] += row[key];
    summary.balance = row.balance;
  }
  return rows;
}

function csv(schedule) {
  const lines = ['Месяц;Платёж;Основной долг;Проценты;Досрочно;Остаток'];
  for (const {month,paid,debt,fee,added,balance} of schedule) {
    lines.push([month,...[paid,debt,fee,added,balance].map(n => (n/100).toFixed(2).replace('.',','))].join(';'));
  }
  return lines.join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') module.exports = {fixed, calculate, years, csv};
