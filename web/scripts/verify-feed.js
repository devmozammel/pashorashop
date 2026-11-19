const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');

const csvPath = path.resolve(__dirname, '../../../pashora_tiktok_catalog.csv');
const content = fs.readFileSync(csvPath, 'utf8');

function parseCSVRow(row) {
    const result = [];
    let insideQuote = false;
    let entry = '';
    for (let i = 0; i < row.length; i++) {
        const char = row[i];
        if (char === '"') {
            if (insideQuote && row[i + 1] === '"') {
                entry += '"';
                i++;
            } else {
                insideQuote = !insideQuote;
            }
        } else if (char === ',' && !insideQuote) {
            result.push(entry);
            entry = '';
        } else {
            entry += char;
        }
    }
    result.push(entry);
    return result;
}

function fetchBuffer(url) {
    return new Promise((resolve, reject) => {
        https.get(url, { headers: { 'User-Agent': 'TikTokBot/1.0' } }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                return fetchBuffer(res.headers.location).then(resolve).catch(reject);
            }
            if (res.statusCode !== 200) {
                return reject(new Error(`Status ${res.statusCode}`));
            }
            const chunks = [];
            res.on('data', d => chunks.push(d));
            res.on('end', () => resolve(Buffer.concat(chunks)));
        }).on('error', reject);
    });
}

async function verify() {
    const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
    console.log(`Total lines: ${lines.length} (Headers + ${lines.length - 1} products)`);

    let shobkichuFound = 0;
    let cloudinaryFound = 0;
    let otherFound = 0;

    const previousUnavailableProducts = [
        'Silicone Suction',
        'The Ordinary Retinol',
        'Mini Multi Cooker',
        'Arc Lighter Flashlight',
        'GearUP K60',
        'Sunford Light'
    ];

    const toTest = [];

    for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVRow(lines[i]);
        const sku = cols[0];
        const title = cols[1];
        const primaryImage = cols[8];
        const additionalImages = cols[9];

        if (primaryImage.includes('shobkichu')) shobkichuFound++;
        else if (primaryImage.includes('cloudinary')) cloudinaryFound++;
        else otherFound++;

        if (additionalImages && additionalImages.includes('shobkichu')) {
            shobkichuFound++;
        }

        for (const target of previousUnavailableProducts) {
            if (title.toLowerCase().includes(target.toLowerCase())) {
                toTest.push({ sku, title, image: primaryImage });
                break;
            }
        }
    }

    console.log('\n--- DOMAIN ANALYSIS ---');
    console.log(`Cloudinary Images: ${cloudinaryFound}`);
    console.log(`Shobkichu Images: ${shobkichuFound}`);
    console.log(`Other Images: ${otherFound}`);

    console.log('\n--- TESTING PREVIOUSLY UNAVAILABLE IMAGES WITH TIKTOKBOT USER-AGENT ---');
    for (const item of toTest) {
        try {
            const buf = await fetchBuffer(item.image);
            const meta = await sharp(buf).metadata();
            console.log(`[PASS] ${item.title.substring(0, 40)} -> HTTP 200, Dimensions: ${meta.width}x${meta.height}, URL: ${item.image}`);
        } catch (err) {
            console.log(`[FAIL] ${item.title}: ${err.message} -> URL: ${item.image}`);
        }
    }

    console.log('\nVERIFICATION COMPLETE!');
}

verify().catch(console.error);
