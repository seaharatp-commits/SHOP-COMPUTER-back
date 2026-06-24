import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// IDs mirror SHOP-COMPUTER-front's src/constant/data/components.ts so the
// front-end mock catalog and this database stay interchangeable.
const CATEGORIES = [
  { code: "cpu", nameTh: "ซีพียู (CPU)", sortOrder: 1 },
  { code: "mainboard", nameTh: "เมนบอร์ด (Mainboard)", sortOrder: 2 },
  { code: "gpu", nameTh: "การ์ดจอ (GPU)", sortOrder: 3 },
  { code: "ram", nameTh: "แรม (RAM)", sortOrder: 4 },
  { code: "storage", nameTh: "ที่จัดเก็บข้อมูล (Storage)", sortOrder: 5 },
  { code: "psu", nameTh: "พาวเวอร์ซัพพลาย (PSU)", sortOrder: 6 },
  { code: "case", nameTh: "เคส (Case)", sortOrder: 7 },
  { code: "cooler", nameTh: "ระบบระบายความร้อน (Cooler)", sortOrder: 8 },
];

const COMPONENTS = [
  { id: "cpu-i5-14600k", category: "cpu", name: "Intel Core i5-14600K", brand: "Intel", price: 11900, specs: ["14 คอร์ / 20 เธรด", "เทอร์โบ 5.3GHz"], image: "/components/cpu.svg" },
  { id: "cpu-i7-14700k", category: "cpu", name: "Intel Core i7-14700K", brand: "Intel", price: 16900, specs: ["20 คอร์ / 28 เธรด", "เทอร์โบ 5.6GHz"], image: "/components/cpu.svg", recommended: true },
  { id: "cpu-r5-7600", category: "cpu", name: "AMD Ryzen 5 7600", brand: "AMD", price: 9900, specs: ["6 คอร์ / 12 เธรด", "เทอร์โบ 5.1GHz"], image: "/components/cpu.svg" },
  { id: "cpu-r7-7800x3d", category: "cpu", name: "AMD Ryzen 7 7800X3D", brand: "AMD", price: 14900, specs: ["8 คอร์ / 16 เธรด", "เกมมิ่งคอร์อันดับ 1"], image: "/components/cpu.svg" },

  { id: "mb-b760", category: "mainboard", name: "ASUS TUF B760M-Plus", brand: "ASUS", price: 5900, specs: ["Socket LGA1700", "DDR5", "WiFi 6"], image: "/components/mainboard.svg" },
  { id: "mb-b650", category: "mainboard", name: "MSI B650 Gaming Plus", brand: "MSI", price: 6500, specs: ["Socket AM5", "DDR5", "PCIe 4.0"], image: "/components/mainboard.svg", recommended: true },
  { id: "mb-z790", category: "mainboard", name: "Gigabyte Z790 Aorus Elite", brand: "Gigabyte", price: 9900, specs: ["Socket LGA1700", "DDR5", "WiFi 6E"], image: "/components/mainboard.svg" },

  { id: "gpu-rtx4060", category: "gpu", name: "RTX 4060 8GB", brand: "NVIDIA", price: 12900, specs: ["8GB GDDR6", "เล่นเกม 1080p ลื่น"], image: "/components/gpu.svg" },
  { id: "gpu-rtx4070", category: "gpu", name: "RTX 4070 Super 12GB", brand: "NVIDIA", price: 22900, specs: ["12GB GDDR6X", "เล่นเกม 1440p"], image: "/components/gpu.svg", recommended: true },
  { id: "gpu-rtx4080", category: "gpu", name: "RTX 4080 Super 16GB", brand: "NVIDIA", price: 39900, specs: ["16GB GDDR6X", "เล่นเกม 4K"], image: "/components/gpu.svg" },
  { id: "gpu-rx7600", category: "gpu", name: "Radeon RX 7600 8GB", brand: "AMD", price: 10900, specs: ["8GB GDDR6", "คุ้มค่าเล่นเกม 1080p"], image: "/components/gpu.svg" },

  { id: "ram-16-ddr5", category: "ram", name: "DDR5 16GB (8x2) 6000MHz", brand: "Kingston", price: 2100, specs: ["16GB Dual Channel", "6000MHz"], image: "/components/ram.svg" },
  { id: "ram-32-ddr5", category: "ram", name: "DDR5 32GB (16x2) 6000MHz", brand: "Corsair", price: 3900, specs: ["32GB Dual Channel", "6000MHz"], image: "/components/ram.svg", recommended: true },
  { id: "ram-64-ddr5", category: "ram", name: "DDR5 64GB (32x2) 6000MHz", brand: "G.Skill", price: 7900, specs: ["64GB Dual Channel", "6000MHz"], image: "/components/ram.svg" },

  { id: "ssd-500", category: "storage", name: "NVMe SSD 500GB", brand: "WD", price: 1490, specs: ["PCIe Gen4", "อ่าน 5000MB/s"], image: "/components/storage.svg" },
  { id: "ssd-1tb", category: "storage", name: "NVMe SSD 1TB", brand: "Samsung", price: 2690, specs: ["PCIe Gen4", "อ่าน 7000MB/s"], image: "/components/storage.svg", recommended: true },
  { id: "ssd-2tb", category: "storage", name: "NVMe SSD 2TB", brand: "Samsung", price: 4990, specs: ["PCIe Gen4", "อ่าน 7000MB/s"], image: "/components/storage.svg" },

  { id: "psu-650", category: "psu", name: "PSU 650W 80+ Bronze", brand: "Corsair", price: 2290, specs: ["650W", "80+ Bronze"], image: "/components/psu.svg" },
  { id: "psu-750", category: "psu", name: "PSU 750W 80+ Gold", brand: "Corsair", price: 3290, specs: ["750W", "80+ Gold"], image: "/components/psu.svg", recommended: true },
  { id: "psu-850", category: "psu", name: "PSU 850W 80+ Gold", brand: "Cooler Master", price: 4190, specs: ["850W", "80+ Gold"], image: "/components/psu.svg" },

  { id: "case-mid", category: "case", name: "Mid Tower RGB Case", brand: "NZXT", price: 1990, specs: ["ATX Mid Tower", "กระจกฝั่งข้าง"], image: "/components/case.svg" },
  { id: "case-airflow", category: "case", name: "Airflow Tower Case", brand: "Lian Li", price: 2990, specs: ["ระบายอากาศดีเยี่ยม", "รองรับ ATX"], image: "/components/case.svg", recommended: true },
  { id: "case-mini", category: "case", name: "Mini-ITX Compact Case", brand: "Cooler Master", price: 2490, specs: ["ขนาดเล็กกะทัดรัด", "เหมาะกับโต๊ะทำงาน"], image: "/components/case.svg" },

  { id: "cooler-air", category: "cooler", name: "Air Cooler Tower 120mm", brand: "DeepCool", price: 990, specs: ["พัดลม 120mm", "เงียบ เย็น"], image: "/components/cooler.svg" },
  { id: "cooler-aio240", category: "cooler", name: "AIO Liquid Cooler 240mm", brand: "Corsair", price: 2490, specs: ["AIO 240mm", "ระบายความร้อนดีเยี่ยม"], image: "/components/cooler.svg", recommended: true },
  { id: "cooler-aio360", category: "cooler", name: "AIO Liquid Cooler 360mm", brand: "NZXT", price: 3990, specs: ["AIO 360mm", "เหมาะกับ CPU ตัวแรง"], image: "/components/cooler.svg" },
];

const PREBUILT_SETS = [
  {
    id: "set-starter",
    name: "Starter Gaming Set",
    tagline: "เริ่มต้นเล่นเกม 1080p ลื่นไหล คุ้มค่าทุกบาท",
    image: "/components/pc-starter.svg",
    badge: "คุ้มค่าที่สุด",
    build: { cpu: "cpu-r5-7600", mainboard: "mb-b650", gpu: "gpu-rx7600", ram: "ram-16-ddr5", storage: "ssd-500", psu: "psu-650", case: "case-mid", cooler: "cooler-air" },
  },
  {
    id: "set-streamer",
    name: "Streamer & Creator Set",
    tagline: "เล่นเกมพร้อมสตรีม ตัดต่อวิดีโอลื่นไม่มีสะดุด",
    image: "/components/pc-streamer.svg",
    badge: "ขายดี",
    build: { cpu: "cpu-i7-14700k", mainboard: "mb-z790", gpu: "gpu-rtx4070", ram: "ram-32-ddr5", storage: "ssd-1tb", psu: "psu-750", case: "case-airflow", cooler: "cooler-aio240" },
  },
  {
    id: "set-flagship",
    name: "Flagship 4K Set",
    tagline: "แรงสุดทุกการใช้งาน เล่นเกม 4K เฟรมเรตสูงสุด",
    image: "/components/pc-flagship.svg",
    badge: "เต็มบบ",
    build: { cpu: "cpu-r7-7800x3d", mainboard: "mb-b650", gpu: "gpu-rtx4080", ram: "ram-32-ddr5", storage: "ssd-2tb", psu: "psu-850", case: "case-airflow", cooler: "cooler-aio360" },
  },
];

async function main() {
  const categoryByCode = new Map<string, string>();
  for (const category of CATEGORIES) {
    const row = await prisma.componentCategory.upsert({
      where: { code: category.code },
      update: { nameTh: category.nameTh, sortOrder: category.sortOrder },
      create: category,
    });
    categoryByCode.set(category.code, row.id);
  }

  for (const component of COMPONENTS) {
    await prisma.component.upsert({
      where: { id: component.id },
      update: {
        name: component.name,
        brand: component.brand,
        price: component.price,
        specs: component.specs,
        imageUrl: component.image,
        isRecommended: Boolean(component.recommended),
      },
      create: {
        id: component.id,
        categoryId: categoryByCode.get(component.category)!,
        name: component.name,
        brand: component.brand,
        price: component.price,
        specs: component.specs,
        imageUrl: component.image,
        isRecommended: Boolean(component.recommended),
        stockQty: 50,
      },
    });
  }

  for (const set of PREBUILT_SETS) {
    await prisma.prebuiltSet.upsert({
      where: { id: set.id },
      update: { name: set.name, tagline: set.tagline, imageUrl: set.image, badge: set.badge },
      create: { id: set.id, name: set.name, tagline: set.tagline, imageUrl: set.image, badge: set.badge },
    });

    for (const [categoryCode, componentId] of Object.entries(set.build)) {
      await prisma.prebuiltSetItem.upsert({
        where: { prebuiltSetId_categoryId: { prebuiltSetId: set.id, categoryId: categoryByCode.get(categoryCode)! } },
        update: { componentId },
        create: { prebuiltSetId: set.id, categoryId: categoryByCode.get(categoryCode)!, componentId },
      });
    }
  }

  const adminEmail = "admin@shopcomputer.local";
  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash: adminPasswordHash, fullName: "Shop Admin", role: "ADMIN" },
  });

  // eslint-disable-next-line no-console
  console.log("Seed completed. Admin login: admin@shopcomputer.local / Admin123!");
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
