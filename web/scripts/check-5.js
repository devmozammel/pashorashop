const fs = require("fs");
const path = require("path");

const csvPath = path.resolve(__dirname, "../../../pashora_tiktok_catalog.csv");
const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(Boolean);

console.log("Total lines in CSV:", lines.length);

const targets = [
    "ফোল্ডেবল",
    "Sunford",
    "VEN-DENS 30000mAh",
    "Prestige",
    "Unisex Henley"
];

lines.slice(1).forEach((l, idx) => {
    targets.forEach(t => {
        if (l.includes(t)) {
            console.log(`Line ${idx + 1}: ${l.substring(0, 120)}`);
        }
    });
});
