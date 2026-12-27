// Run with node test.mjs. All records are generated or defined here.
import assert from 'node:assert/strict'
import {demo} from './demo.js'
import {add, avg, checkData, days, indexData, list, period, report, timeline, ymd} from './reports.js'

assert.equal(ymd(new Date('2024-02-29T20:00:00Z')), '2024-03-01')
assert.equal(add('2024-03-01', -1), '2024-02-29')
assert.equal(days('2024-02-28', '2024-03-01'), 3)
const day = '2024-03-01'
const sample = {
  version: 1, asOf: day + 'T12:00:00Z', demo: true,
  groups: ['A'], sections: ['B'], suppliers: [['C', 10]],
  products: [['001', 'D', 100, 60, 2, 'kg', 0, 0, 0, 2, 1, 10, 90, 1]],
  sales: [
    [1, '2024-02-29', '09:00:00', 100, 0, '01'],
    [2, day, '09:05:00', 140, 1, '02', '1', '2', 0, 0, 0, 45],
    [3, day, '10:00:00', -50, 0, '01'],
    [4, day, '11:00:00', 0, 0, '01'],
    [5, '2024-03-02', '09:00:00', 100, 0, '01']
  ],
  lines: [[0, 0, 1, 100, 60, 100], [1, 0, 1.5, 90, 60, 100, 1], [2, 0, -.5, 100, 60, 100, 0]],
  orders: [[1, day, 0, 180, 120]], incoming: [[0, 0, 3, 60, 100]],
  expenses: [[day, 'E', 40, 5]], aliases: [['00021', 0]],
  audits: [[day, 1, 0, 3, 2, -1, 100, '001']]
}
for (const patch of [{version: 0}, {lines: [[9, 0, 1, 1, 1, 1]]}, {incoming: [[0, -1, 3, 60, 100]]},
  {expenses: [['2024-02-30', 'E', 1, 0]]}, {expenses: [[day, 'E', NaN, 0]]}]) {
  assert.throws(() => checkData({...sample, ...patch}))
}
const ix = indexData(checkData(sample))
const ctx = period(ix, day, day)
assert.deepEqual([ix.empty, ix.future, ix.marked, ix.aliases.get('00021')], [1, 1, 1, 0])
assert.deepEqual(ctx.current, {total: 90, n: 1, gross: 140, refund: 50, rn: 1, cost: 60, earn: 25,
  card: 140, cash: -50, incoming: 180, out: 40, in: 5})
assert.equal(avg(ctx.current), 140)
assert.equal(ctx.before.total, 100)
assert.equal(timeline(ctx).length, 24)
assert.deepEqual(timeline(ctx).slice(9, 11).map(p => [p.a.total, p.b.total]), [[140, 100], [-50, 0]])
const rows = id => report(ctx, id).rows
assert.deepEqual(rows('tickets').map(r => r[0]), [4, 3, 2]) // Empty receipts stay in the log.
assert.equal(ctx.sales.length, 2)
assert.deepEqual(rows('returns').map(r => r[0]), [3])
assert.equal(rows('tickets').find(r => r[0] === 2)[7], 5) // Rounded ticket differs from line values.
assert.deepEqual(rows('discounts')[0].slice(3), [1.5, 15])
assert.deepEqual(rows('turn')[0].slice(3), [3, 1, 2, 180, 85])
assert.deepEqual(rows('products')[0].slice(3, 7), [1, 85, 60, 25])
assert.deepEqual(rows('audit')[0].slice(4), [3, 2, -1, 100])
assert.equal(rows('deficit').length, 1)
assert.equal(rows('fiscal').length, 2)
assert.equal(rows('vat')[0][2], 85)
assert.throws(() => report(ctx, 'unknown'))

const store = indexData(checkData(demo()))
const all = period(store, store.first, store.last)
assert.equal(all.len, 200)
assert.equal(store.future, 0)
assert.equal(new Set(list.map(r => r.id)).size, list.length)
const sum = (rows, col) => rows.reduce((total, row) => total + row[col], 0)
const totals = {days: 5, months: 5, hour: 5, cashiers: 5, cash: 5, payments: 5, tickets: 6,
  products: 4, groups: 2, sections: 2, vendors: 2, baskets: 5, fiscal: 2, vat: 2, money: 1, turn: 7}
const incoming = {orders: 3, received: 4, supply: 2, turn: 6}
for (const {id} of list) {
  const {columns, rows} = report(all, id)
  assert.ok(columns.length && (rows.length || id === 'audit'), id)
  for (const row of rows) {
    assert.equal(row.length, columns.length, id)
    assert.ok(row.every(v => v === null || typeof v === 'string' || Number.isFinite(v)), id)
  }
  // The demo has exact line totals. Real tickets can include rounding.
  if (id in totals) assert.equal(sum(rows, totals[id]), all.current.total, id)
  if (id in incoming) assert.equal(sum(rows, incoming[id]), all.current.incoming, id)
}
assert.equal(timeline(all).reduce((s, p) => s + p.a.total, 0), all.current.total)
console.log(`Passed date, validation, accounting and demo checks for ${list.length} reports.`)
import {mergeSnapshots} from './live.js'
const current = {...sample, products:[['002','E',50,35,2,'kg',0,0,0,2,1,0,44],...sample.products],
 since:day,asOf:day+'T13:00:00Z',sales:[[11,day,'10:00:00',50,1,'01']],lines:[[0,0,1,50,35,50]]}
const merged=mergeSnapshots(sample,current)
assert.deepEqual(merged.sales.map(s=>s[0]),[1,11])
assert.deepEqual(merged.lines.map(l=>l.slice(0,2)),[[0,1],[1,0]])
assert.equal(mergeSnapshots(current,sample),current)
assert.throws(()=>mergeSnapshots(sample,{...current,since:'2025-01-01'}))

const tillsOnly={...current,suppliers:[['X',0], ...current.suppliers],orders:[],incoming:[],orderSource:'base'}
const partial=mergeSnapshots(sample,tillsOnly)
assert.equal(partial.ordersAsOf,sample.asOf)
assert.deepEqual(partial.orders,[[1,day,1,180,120]])
assert.deepEqual(partial.incoming,[[0,1,3,60,100]])
assert.equal(sample.incoming[0][1],0)
assert.equal(report(period(indexData(checkData(partial)),day,day),'orders').rows[0][2],'C')
