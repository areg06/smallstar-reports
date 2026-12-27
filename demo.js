// A fictitious grocery shop. No network, storage or real store records.
export function demo() {
  const now = new Date()
  const clock = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Yerevan', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(now).map(part => [part.type, part.value]))
  const today = Date.UTC(+clock.year, clock.month - 1, +clock.day) / 86400000
  const elapsed = clock.hour * 3600 + clock.minute * 60 + Number(clock.second)
  const groups = ['Հացաբուլկեղեն', 'Կաթնամթերք', 'Միրգ և բանջարեղեն', 'Մսամթերք',
    'Բակալեա', 'Ըմպելիքներ', 'Քաղցրավենիք', 'Տնտեսական ապրանքներ']
  const sections = ['Թարմ մթերք', 'Սառնարան', 'Մթերային բաժին', 'Կենցաղային բաժին']
  const suppliers = [
    ['Հացի արտադրամաս', 0], ['Կաթի գործարան', 86400], ['Գյուղացիական տնտեսություն', 37500],
    ['Մսի արտադրամաս', 51400], ['Մթերքի մեծածախ պահեստ', 72000], ['Ըմպելիքների գործարան', 0],
    ['Հրուշակեղենի արտադրամաս', 28600], ['Կենցաղային ապրանքների պահեստ', 15900]
  ]
  const products = [], popular = []
  // Weight in the basket, name, retail, cost, stock, reorder point, by kg, discount %.
  function stock(group, section, rows) {
    for (const [weight, name, price, cost, qty, threshold, scale = 0, discount = 0] of rows) {
      const index = products.length
      products.push([String(1001 + index), name, price, cost, qty, scale ? 'կգ' : 'հատ',
        group, group, section, threshold, scale, discount, Math.round(price * .95 / 10) * 10])
      for (let i = 0; i < weight; i++) popular.push(index)
    }
  }
  stock(0, 0, [
    [12, 'Հաց մատնաքաշ', 250, 185, 34, 12],
    [10, 'Լավաշ 400 գ', 400, 300, 26, 10],
    [5, 'Հաց տարեկանի', 450, 340, 8, 10],
    [4, 'Բուլկի չամիչով', 200, 130, 22, 8],
    [2, 'Հաց ամբողջահատիկ', 600, 450, 14, 5, 0, 10],
    [3, 'Խաչապուրի', 500, 350, 12, 6]
  ])
  stock(1, 1, [
    [14, 'Պանիր Լոռի', 3200, 2480, 18.5, 6, 1, 10],
    [9, 'Պանիր չանախ', 2880, 2240, 11.75, 5, 1],
    [5, 'Պանիր հյուսած', 3840, 3040, 3.5, 4, 1],
    [9, 'Կաթ 3.2% 1 լ', 620, 490, 36, 15],
    [7, 'Մածուն 500 գ', 450, 340, 24, 10],
    [5, 'Թթվասեր 20% 200 գ', 500, 390, 22, 8],
    [4, 'Կաթնաշոռ 180 գ', 580, 450, 18, 8],
    [3, 'Կարագ 200 գ', 1350, 1040, 28, 6, 0, 10]
  ])
  stock(2, 0, [
    [6, 'Խնձոր կարմիր', 560, 400, 31.5, 10, 1],
    [5, 'Բանան', 880, 680, 24, 8, 1],
    [4, 'Տանձ', 720, 520, 9, 4, 1],
    [9, 'Կարտոֆիլ', 240, 160, 65, 20, 1],
    [7, 'Լոլիկ', 640, 480, 24.5, 8, 1],
    [6, 'Վարունգ', 480, 360, 5, 8, 1],
    [5, 'Սոխ', 320, 240, 30, 8, 1],
    [3, 'Գազար', 360, 240, 16, 5, 1]
  ])
  stock(3, 1, [
    [5, 'Հավի կրծքամիս', 2480, 1960, 16, 5, 1],
    [4, 'Տավարի փափկամիս', 4480, 3640, 13.5, 4, 1],
    [3, 'Աղացած միս', 3360, 2640, 8, 4, 1],
    [3, 'Երշիկ կիսաապխտած', 3680, 2880, 11, 3, 1],
    [3, 'Նրբերշիկ 400 գ', 1200, 890, 15, 6, 0, 10]
  ])
  stock(4, 2, [
    [4, 'Բրինձ երկարահատիկ 1 կգ', 900, 680, 45, 12],
    [3, 'Հնդկաձավար 800 գ', 720, 540, 33, 8],
    [4, 'Ալյուր 1 կգ', 490, 370, 37, 10],
    [4, 'Շաքարավազ 1 կգ', 470, 380, 43, 10],
    [5, 'Ձեթ արևածաղկի 1 լ', 1100, 860, 9, 12, 0, 10],
    [5, 'Մակարոն 500 գ', 550, 390, 38, 10],
    [6, 'Ձու 10 հատ', 850, 690, 19, 8],
    [4, 'Սուրճ աղացած 100 գ', 980, 740, 32, 8]
  ])
  stock(5, 2, [
    [10, 'Աղբյուրի ջուր 1.5 լ', 250, 160, 81, 24],
    [6, 'Հանքային ջուր 0.5 լ', 220, 140, 58, 18],
    [4, 'Ծիրանի հյութ 1 լ', 850, 620, 35, 10],
    [3, 'Նռան հյութ 1 լ', 1300, 980, 23, 6, 0, 10],
    [4, 'Լիմոնադ տանձի 1 լ', 500, 350, 42, 12],
    [3, 'Սառը թեյ դեղձի 0.5 լ', 420, 290, 28, 8]
  ])
  stock(6, 2, [
    [4, 'Շոկոլադ կաթնային 90 գ', 650, 460, 29, 8],
    [3, 'Շոկոլադ սև 90 գ', 800, 560, 6, 8, 0, 15],
    [4, 'Թխվածքաբլիթ 250 գ', 580, 410, 34, 10],
    [3, 'Վաֆլի 180 գ', 450, 320, 27, 8],
    [3, 'Կոնֆետ ընկույզով', 3520, 2640, 12.25, 4, 1],
    [2, 'Մրգային մարմելադ 200 գ', 690, 480, 19, 5]
  ])
  stock(7, 3, [
    [3, 'Անձեռոցիկ 100 հատ', 380, 250, 36, 10],
    [2, 'Սպասք լվանալու հեղուկ 500 մլ', 850, 580, 15, 5],
    [2, 'Ձեռքի օճառ 90 գ', 350, 230, 26, 8],
    [1, 'Թղթե սրբիչ 2 հատ', 950, 680, 0, 6],
    [2, 'Աղբի տոպրակ 35 լ', 600, 420, 21, 6, 0, 10]
  ])

  const sales = [], lines = [], orders = [], incoming = [], expenses = []
  const replenishment = products.map(() => 0)
  const intervals = [1, 2, 2, 3, 6, 4, 5, 7]
  // Warm up the order cycles so a date shared by two snapshots keeps the same receipts.
  for (let day = today - 206; day <= today; day++) {
    const date = new Date(day * 86400000)
    const ymd = date.toISOString().slice(0, 10)
    const visible = day >= today - 199
    let seed = Math.imul(day, 0x9e3779b1) >>> 0
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
    const pick = n => Math.floor(random() * n)
    for (let s = 0; s < suppliers.length; s++) {
      if ((day + s) % intervals[s]) continue
      let total = 0
      for (const [p, product] of products.entries()) {
        const qty = replenishment[p]
        if (product[7] !== s || !qty) continue
        replenishment[p] = 0
        if (visible) incoming.push([orders.length, p, qty, product[3], product[2]])
        total += qty * product[3]
      }
      const paid = random() < .75 ? total : Math.floor(total / 200) * 100
      if (visible && total) orders.push([day * 10 + s, ymd, s, total, paid])
    }
    if (visible) {
      if (day % 2 === 0) expenses.push([ymd, 'Տրանսպորտ', 1800 + pick(16) * 100, 0])
      if (day % 3 === 0) expenses.push([ymd, 'Փաթեթավորում', 900 + pick(11) * 100, 0])
      if (day % 5 === 0) expenses.push([ymd, 'Մաքրություն', 1300 + pick(15) * 100, 0])
      if (day % 10 === 0) expenses.push([ymd, 'Տարայի վերադարձ', 0, 500 + pick(10) * 100])
      if (date.getUTCDate() === 5) expenses.push([ymd, 'Վարձակալություն', 165000, 0])
      if (date.getUTCDate() === 15) expenses.push([ymd, 'Կոմունալ վճարներ', 46000 + pick(75) * 100, 0])
    }
    // Reset the stream after order and expense generation for repeatable sales.
    seed = Math.imul(day, 0x85ebca6b) >>> 0
    const busy = [1.19, .88, .94, .98, 1, 1.12, 1.27][date.getUTCDay()]
    const count = Math.round((57 + pick(21) + 7 * Math.sin(day / 12)) * busy)
    const times = Array.from({length: count}, (_, i) => {
      if (!i) return pick(1800)
      const peak = random() < .44
      return peak ? 16 * 3600 + pick(6 * 3600) : 7 * 3600 + pick(17 * 3600)
    }).sort((a, b) => a - b)
    let previous
    for (const [i, seconds] of times.entries()) {
      if (day === today && seconds > elapsed) break
      const time = new Date(seconds * 1000).toISOString().slice(11, 19)
      const cashier = String(1 + (day + Math.floor(seconds / 28800) + pick(2)) % 4).padStart(2, '0')
      const refund = previous && random() < .013
      const card = refund ? previous.card : Number(random() < .56)
      const basket = []
      if (refund) {
        const [p, qty, price, cost, nominal] = previous.item
        basket.push([p, -qty, price, cost, nominal])
        previous = null
      } else {
        const size = 1 + pick(4) + pick(3)
        while (basket.length < size) {
          const p = popular[pick(popular.length)]
          if (basket.some(item => item[0] === p)) continue
          const [, , nominal, cost, , , , , , , scale, discount] = products[p]
          const qty = scale ? (2 + pick(11)) / 8 : random() < .72 ? 1 : 2 + pick(2)
          const price = discount && random() < .48 ? nominal * (100 - discount) / 100 : nominal
          basket.push([p, qty, price, cost, nominal])
        }
        previous = {card, item: basket[pick(size)]}
      }
      let total = 0
      for (const item of basket) {
        replenishment[item[0]] += item[1]
        total += item[1] * item[2]
        if (visible) lines.push([sales.length, ...item])
      }
      if (visible) sales.push([day * 1000 + i, ymd, time, total, card, cashier])
    }
  }
  return {version: 1, asOf: now.toISOString(), demo: true, groups, sections, suppliers,
    products, sales, lines, orders, incoming, expenses}
}
