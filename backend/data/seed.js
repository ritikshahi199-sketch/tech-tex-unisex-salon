const INITIAL_DB = {
  salonInfo: {
    brandName: "TECH-TEX",
    fullName: "TECH-TEX Unisex Salon",
    tagline: "All-in-One Salon Management OS",
    gstNumber: "09AABCT1234F1Z5",
    gstRate: 0.18,
    supportPhone: "+91 7237042741",
    supportEmail: "ritikshahi199@gmail.com"
  },
  branches: [
    { id: "br-1", name: "TECH-TEX Lucknow - Gomti Nagar", city: "Lucknow", phone: "+91 7237042741" },
    { id: "br-2", name: "TECH-TEX Chandigarh - Sector 17", city: "Chandigarh", phone: "+91 7237042741" }
  ],
  users: [
    { id: "usr-1", name: "Ritik Shahi", loginId: "owner", email: "ritikshahi199@gmail.com", mobile: "7237042741", password: "123", role: "owner", branchId: "all", staffId: null },
    { id: "usr-2", name: "Branch Manager", loginId: "manager", email: "manager@techtex.in", mobile: "7237042741", password: "123", role: "manager", branchId: "br-1", staffId: null },
    { id: "usr-3", name: "Reception Desk", loginId: "reception", email: "reception@techtex.in", mobile: "7237042741", password: "123", role: "reception", branchId: "br-1", staffId: null },
    { id: "usr-4", name: "Faishal Khan", loginId: "staff1", email: "staff1@techtex.in", mobile: "7237042741", password: "123", role: "staff", branchId: "br-1", staffId: "st-1" },
    { id: "usr-5", name: "Priya Sharma", loginId: "staff2", email: "staff2@techtex.in", mobile: "7237042741", password: "123", role: "staff", branchId: "br-1", staffId: "st-2" },
    { id: "usr-6", name: "Aarav Mehta", loginId: "staff3", email: "staff3@techtex.in", mobile: "7237042741", password: "123", role: "staff", branchId: "br-2", staffId: "st-3" }
  ],
  services: [
    { id: "srv-1", menu: "Men's Menu", category: "Hair & Beard", name: "Hair Cut", price: 250, menuPrice: 350, duration: 30, revisitDays: 30, careTip: "Mild shampoo 2-3x/week & light serum lagayein. 30 din me baal dobara grow ho jate hain — sharp look ke liye 30 din baad trim karwayein." },
    { id: "srv-2", menu: "Men's Menu", category: "Hair & Beard", name: "Beard Grooming", price: 150, menuPrice: 200, duration: 20, revisitDays: 21, careTip: "Rozana beard oil lagayein aur soft brush karein. 21 din me clean beard shape ke liye revisit karein." },
    { id: "srv-3", menu: "Men's Menu", category: "Skin & Facial", name: "O3+ Radiance Facial", price: 1500, menuPrice: 2000, duration: 60, revisitDays: 28, careTip: "24 ghante tak face wash avoid karein aur roz SPF 50 sunscreen lagayein. 28 din baad next facial schedule karein." },
    { id: "srv-4", menu: "Men's Menu", category: "Skin & Facial", name: "D-Tan Pack - O3+", price: 500, menuPrice: 650, duration: 30, revisitDays: 28, careTip: "Dhoop me sunscreen zaroor lagayein. 28 din me skin glow maintain rakhne ke liye D-Tan karwayein." },
    { id: "srv-5", menu: "Unisex Menu", category: "Hair Colour", name: "Global Hair Colour", price: 2800, menuPrice: 3500, duration: 90, revisitDays: 45, careTip: "Sulfate-free colour-protect shampoo use karein. 45 din me root touch-up due hota hai." },
    { id: "srv-6", menu: "Unisex Menu", category: "Hair Treatment", name: "Keratin Smoothening", price: 3500, menuPrice: 4500, duration: 120, revisitDays: 60, careTip: "72 ghante tak baal gile na karein aur sulfate-free mask use karein. 60 din baad touch-up/spa karwayein." },
    { id: "srv-7", menu: "Unisex Menu", category: "Hair Cut", name: "Women's Layer Cut & Blow Dry", price: 699, menuPrice: 899, duration: 45, revisitDays: 45, careTip: "Heat protectant spray use karein. 45 din me split-ends trim aur layer refresh karwayein." },
    { id: "srv-8", menu: "Unisex Menu", category: "Nails & Spa", name: "Crystal Spa Pedicure", price: 799, menuPrice: 999, duration: 45, revisitDays: 30, careTip: "Raat me foot cream lagayein. 30 din me smooth heels ke liye spa pedicure due hota hai." },
    { id: "srv-9", menu: "Unisex Menu", category: "Hair Treatment", name: "L'Oreal Deep Hair Spa", price: 900, menuPrice: 1200, duration: 45, revisitDays: 30, careTip: "Garam paani se baal na dhoyein. 30 din me deep nourishment ke liye next spa book karein." }
  ],
  staff: [
    { id: "st-1", loginId: "staff1", name: "Faishal Khan", branchId: "br-1", roleTitle: "Senior Stylist", commissionRate: 15, monthlyTarget: 45000, settledAmount: 0, available: true },
    { id: "st-2", loginId: "staff2", name: "Priya Sharma", branchId: "br-1", roleTitle: "Skin & Facial Expert", commissionRate: 18, monthlyTarget: 55000, settledAmount: 0, available: true },
    { id: "st-3", loginId: "staff3", name: "Aarav Mehta", branchId: "br-2", roleTitle: "Master Colourist", commissionRate: 20, monthlyTarget: 60000, settledAmount: 0, available: true }
  ],
  membershipPlans: [
    { id: "mem-1", name: "TECH-TEX Gold Club", price: 2999, validityDays: 180, discountPercent: 15, benefits: "15% off all services, priority slots, 1 free Hair Spa" },
    { id: "mem-2", name: "TECH-TEX Platinum VIP", price: 5999, validityDays: 365, discountPercent: 25, benefits: "25% off all services, 10% off retail products, 2 free Facials" }
  ],
  servicePackages: [
    { id: "pkg-1", name: "Men's Grooming 5-Pack", price: 1199, totalCredits: 5, includedServices: "Hair Cut / Beard Grooming", validityDays: 180 },
    { id: "pkg-2", name: "Bridal & Glow 4-Pack", price: 4999, totalCredits: 4, includedServices: "O3+ Facial / D-Tan / Pedicure", validityDays: 120 }
  ],
  customers: [],
  inventory: [
    { id: "inv-1", branchId: "br-1", name: "L'Oreal Majirel 4.0 Colour Tube", type: "Salon Usage", stock: 18, minStock: 10, unit: "tubes", costPrice: 320, retailPrice: 0 },
    { id: "inv-2", branchId: "br-1", name: "O3+ Bridal Facial Kit", type: "Salon Usage", stock: 6, minStock: 8, unit: "kits", costPrice: 850, retailPrice: 0 },
    { id: "inv-3", branchId: "br-1", name: "L'Oreal Liss Unlimited Serum 125ml", type: "Retail Product", stock: 14, minStock: 5, unit: "bottles", costPrice: 480, retailPrice: 750 },
    { id: "inv-4", branchId: "br-1", name: "Moroccanoil Hydrating Shampoo 250ml", type: "Retail Product", stock: 9, minStock: 4, unit: "bottles", costPrice: 1200, retailPrice: 1850 }
  ],
  purchases: [],
  expenses: [],
  nextQueueCounter: 1,
  appointments: [],
  bills: [],
  messages: [],
  staffNotifications: [],
  demoRequests: []
};

module.exports = { INITIAL_DB };
