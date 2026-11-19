const fs = require('fs');
const path = require('path');

const layoutPath = path.resolve(__dirname, '../app/layout.js');
let code = fs.readFileSync(layoutPath, 'utf8');

// Normalize line breaks for matching
const isCRLF = code.includes('\r\n');
const EOL = isCRLF ? '\r\n' : '\n';

const oldOrg = `"@type": "Organization",`;
const newOrg = `"@type": "OnlineStore",${EOL}        "alternateName": ["Pashora", "পাশোরা শপ", "Pashora Bangladesh"],${EOL}        "description": "পাশোরা শপ (Pashora Shop) বাংলাদেশের প্রিমিয়াম অনলাইন শপিং প্ল্যাটফর্ম। গ্যাজেট, হোম অ্যাপ্লায়েন্স ও লাইফস্টাইল পণ্য সেরা মূল্যে ক্যাশ অন ডেলিভারি সুবিধায় পাওয়া যায়।",`;

const oldSearchBlock = `"potentialAction": {${EOL}            "@type": "SearchAction",${EOL}            "target": \`\${siteUrl}/shop?search={search_term_string}\`,${EOL}            "query-input": "required name=search_term_string"${EOL}        }`;

const newSearchBlock = `"name": "Pashora Shop",${EOL}        "alternateName": "পাশোরা শপ",${EOL}        "potentialAction": {${EOL}            "@type": "SearchAction",${EOL}            "target": {${EOL}                "@type": "EntryPoint",${EOL}                "urlTemplate": \`\${siteUrl}/shop?search={search_term_string}\`${EOL}            },${EOL}            "query-input": "required name=search_term_string"${EOL}        }`;

const oldLocal = `"@type": "ClothingStore",`;
const newLocal = `"@type": "Store",${EOL}        "currenciesAccepted": "BDT",${EOL}        "paymentAccepted": "Cash on Delivery, bKash, Nagad",`;

if (code.includes(oldOrg)) {
    code = code.replace(oldOrg, newOrg);
    console.log("[OK] Updated Organization -> OnlineStore schema");
}
if (code.includes(oldSearchBlock)) {
    code = code.replace(oldSearchBlock, newSearchBlock);
    console.log("[OK] Updated WebSite SearchAction schema");
}
if (code.includes(oldLocal)) {
    code = code.replace(oldLocal, newLocal);
    console.log("[OK] Updated ClothingStore -> Store schema");
}

fs.writeFileSync(layoutPath, code, 'utf8');
console.log("Layout SEO schema update completed!");
