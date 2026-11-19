const fs = require('fs');
const path = require('path');

// 1. Fix shop/page.js
const shopPath = path.resolve(__dirname, '../app/(store)/shop/page.js');
let shopContent = fs.readFileSync(shopPath, 'utf8');
shopContent = shopContent.replace("};\r\n};\r\n}", "}\r\n};").replace("};\n};\n}", "}\n};");
// Also handle direct pattern:
shopContent = shopContent.replace(/\s*images:\s*\[`\${siteUrl}\/logo\.png`\],\s*\}\s*\}\s*;\s*\}\s*;\s*\}\s*export default async function ShopPage/, '\n            images: [`${siteUrl}/logo.png`],\n        }\n    };\n}\n\nexport default async function ShopPage');
fs.writeFileSync(shopPath, shopContent, 'utf8');
console.log("Fixed shop/page.js");

// 2. Fix lp/[slug]/page.js
const lpPath = path.resolve(__dirname, '../app/lp/[slug]/page.js');
let lpContent = fs.readFileSync(lpPath, 'utf8');
lpContent = lpContent.replace('`এত কম দামে এই কোয়ালিটি আর পাইনি। ${siteName} সত্যিই বিশ্বস্ত।`', '"এত কম দামে এই কোয়ালিটি আর পাইনি। Pashora Shop সত্যিই বিশ্বস্ত।"');
fs.writeFileSync(lpPath, lpContent, 'utf8');
console.log("Fixed lp/[slug]/page.js");
