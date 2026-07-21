export const goodsData = [
    { id: 'food', name: 'เสบียงอาหาร', basePrice: 10, variance: 3, icon: '/items/food.jpg', type: 'normal' },
    { id: 'iron', name: 'แร่เหล็ก', basePrice: 25, variance: 8, icon: '/items/iron.jpg', type: 'normal' },
    { id: 'silk', name: 'ผ้าไหม', basePrice: 60, variance: 20, icon: '/items/silk.jpg', type: 'normal' },
    { id: 'potion', name: 'ยารักษา', basePrice: 45, variance: 15, icon: '/items/potion.jpg', type: 'normal' },
    { id: 'mana', name: 'คริสตัลมานา', basePrice: 120, variance: 40, icon: '/items/mana.jpg', type: 'normal' },
    { id: 'scroll', name: 'คัมภีร์เวทมนตร์', basePrice: 250, variance: 80, icon: '/items/scroll.jpg', type: 'normal' },
    { id: 'sword', name: 'ดาบอัศวิน', basePrice: 400, variance: 100, icon: '/items/sword.jpg', type: 'normal' },
    { id: 'dragonscale', name: 'เกล็ดมังกร', basePrice: 800, variance: 250, icon: '/items/dragonscale.jpg', type: 'normal' },
    { id: 'mithril', name: 'แร่มิธริล', basePrice: 1200, variance: 400, icon: '/items/mithril.jpg', type: 'normal' },
    { id: 'wine', name: 'ไวน์ชั้นเลิศ', basePrice: 300, variance: 150, icon: '/items/wine.jpg', type: 'illegal' }, // Making wine illegal in some cities to keep a contraband item
];

export const citiesData = [
    {
        id: 'riverwood',
        name: 'Riverwood',
        description: 'หมู่บ้านเกษตรกรรมอันเงียบสงบ แหล่งผลิตอาหารหลัก',
        bg: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
        produces: ['food', 'potion'],
        consumes: ['iron', 'sword'],
        guardChance: 0.05
    },
    {
        id: 'ironforge',
        name: 'Ironforge',
        description: 'เมืองแห่งเหมืองแร่และช่างตีเหล็ก ควันโขมงตลอดวัน',
        bg: 'https://images.unsplash.com/photo-1542361345-89e58247f2d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
        produces: ['iron', 'sword', 'mithril'],
        consumes: ['food', 'silk', 'wine'],
        guardChance: 0.1
    },
    {
        id: 'solitude',
        name: 'Solitude',
        description: 'เมืองหลวงอันมั่งคั่ง ศูนย์กลางการค้าและการเมือง',
        bg: 'https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
        produces: ['silk', 'wine', 'scroll'],
        consumes: ['dragonscale', 'mana'],
        guardChance: 0.4
    },
    {
        id: 'winterhold',
        name: 'Winterhold',
        description: 'วิทยาลัยเวทมนตร์ท่ามกลางพายุหิมะอันหนาวเหน็บ',
        bg: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
        produces: ['mana', 'scroll', 'potion'],
        consumes: ['food', 'iron', 'wine'],
        guardChance: 0.2
    },
    {
        id: 'sunken_city',
        name: 'Sunken City',
        description: 'เมืองใต้ดินของเหล่าอาชญากรและตลาดมืด',
        bg: 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
        produces: ['dragonscale', 'wine'],
        consumes: ['sword', 'mithril'],
        guardChance: 0.8
    }
];

export const upgradesData = [
    { id: 'cart_wood', name: 'เกวียนไม้', capacity: 150, price: 1000 },
    { id: 'cart_iron', name: 'เกวียนหุ้มเหล็ก', capacity: 250, price: 3500 },
    { id: 'cart_magic', name: 'กระเป๋ามิติเวทมนตร์', capacity: 500, price: 10000 },
    { id: 'airship', name: 'เรือเหาะหลวง', capacity: 1000, price: 50000 },
];

export const rumorsData = [
    { goodId: 'food', type: 'high', multiplier: 2.0, msg: "เกิดภัยแล้งที่ {city} พวกเขาต้องการอาหารด่วน ราคากำลังพุ่ง!" },
    { goodId: 'iron', type: 'low', multiplier: 0.5, msg: "มีการค้นพบเหมืองแร่ใหม่ที่ {city} เหล็กราคาตกต่ำสุดๆ!" },
    { goodId: 'silk', type: 'high', multiplier: 2.5, msg: "ขุนนางใน {city} กำลังจัดงานเลี้ยง ต้องการผ้าไหมจำนวนมาก!" },
    { goodId: 'dragonscale', type: 'high', multiplier: 3.0, msg: "นักเล่นแร่แปรธาตุที่ {city} ต้องการเกล็ดมังกรด่วน ให้ราคางามมาก!" },
    { goodId: 'potion', type: 'high', multiplier: 2.0, msg: "เกิดโรคระบาดที่ {city} ยารักษาขาดแคลนหนัก!" },
    { goodId: 'wine', type: 'high', multiplier: 2.5, msg: "เศรษฐีที่ {city} เหมาไวน์ไปหมดตลาด ตอนนี้ของขาดสุดๆ!" },
];

export const rpgEventsData = [
    {
        title: "พบขบวนคาราวานล่ม",
        desc: "คุณพบซากรถม้าของพ่อค้าที่ถูกโจรปล้น มีของบางอย่างหลงเหลืออยู่",
        choices: [
            { text: "ค้นหาของมีค่า (รับ 200 G)", result: { type: 'money', amount: 200, msg: "คุณพบถุงเงินที่ซ่อนไว้!" } },
            { text: "เดินผ่านไป (ปลอดภัยไว้ก่อน)", result: { type: 'none', msg: "คุณเดินทางต่อไปอย่างระมัดระวัง" } }
        ]
    },
    {
        title: "นักบวชเร่ร่อนขอความช่วยเหลือ",
        desc: "นักบวชชราขอบริจาคเงินเพื่อช่วยเหลือเด็กกำพร้า",
        choices: [
            { text: "บริจาค 100 G", requirement: { item: 'money', amount: 100 }, result: { type: 'item', item: 'potion', amount: 3, msg: "นักบวชมอบยารักษา 3 ขวดเพื่อตอบแทนน้ำใจ" } },
            { text: "ปฏิเสธ", result: { type: 'none', msg: "นักบวชเดินจากไปอย่างเงียบๆ" } }
        ]
    }
];

export const titles = [
    { name: 'พ่อค้าฝึกหัด (Apprentice)', xp: 0, perkDesc: 'ไม่มีความสามารถพิเศษ', perk: {} },
    { name: 'พ่อค้าพเนจร (Wandering Merchant)', xp: 1000, perkDesc: 'ดอกเบี้ยกู้ยืมลดเหลือ 4%', perk: { debtInterest: 0.04 } },
    { name: 'พ่อค้ามากประสบการณ์ (Veteran Trader)', xp: 5000, perkDesc: 'ขายสินค้าได้กำไรเพิ่ม 5%', perk: { debtInterest: 0.04, sellBonus: 1.05 } },
    { name: 'เศรษฐีท้องถิ่น (Local Wealthy)', xp: 20000, perkDesc: 'ดอกเบี้ยกู้ยืมลดเหลือ 3%', perk: { debtInterest: 0.03, sellBonus: 1.05 } },
    { name: 'เจ้าสัวแห่งอาณาจักร (Tycoon)', xp: 100000, perkDesc: 'ขายสินค้าได้กำไรเพิ่ม 10%', perk: { debtInterest: 0.03, sellBonus: 1.10 } },
    { name: 'ราชาแห่งการค้า (Merchant King)', xp: 500000, perkDesc: 'ลดโอกาสเจอโจร 50%', perk: { debtInterest: 0.02, sellBonus: 1.10, safeTravel: true } },
    { name: 'ตำนานผู้มั่งคั่ง (Legendary Wealth)', xp: 1000000, perkDesc: 'ขายแพง 15%, ดอกเบี้ย 1%', perk: { debtInterest: 0.01, sellBonus: 1.15, safeTravel: true } }
];

export const BGM_URL = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
