const fs = require('fs');
const path = require('path');

const headers = [
    "sku_id",
    "title",
    "description",
    "availability",
    "condition",
    "price",
    "sale_price",
    "link",
    "image_link",
    "additional_image_link",
    "brand",
    "product_type",
    "google_product_category",
    "age_group",
    "gender",
    "item_group_id",
    "custom_label_0"
];

function escapeCsv(val) {
    if (val === null || val === undefined || val === "") return '""';
    const str = String(val);
    if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return `"${str}"`;
}

const sku_id = "cmvfphggv0002pwgexx0ng75a";
const title = "B72-B True Wireless Bluetooth Earbuds";
const description = "B72-B True Wireless Bluetooth Earbuds with premium Hi-Fi stereo sound and deep bass. Features digital LED display charging case, long playtime, lightweight ergonomic fit, and IPX4 water resistance. Fast home delivery across Bangladesh with Cash on Delivery.";
const availability = "in stock";
const condition = "new";
const link = "https://www.pashorashop.com/product/b72-b-true-wireless-bluetooth-earbuds";
const image_link = "https://res.cloudinary.com/fyxpjjdd/image/upload/c_pad,w_800,h_800,b_white,f_jpg/v1793019951/pashora-shop/yuqj4zhk87yvosbzyay1.jpg";
const additional_image_link = "https://res.cloudinary.com/fyxpjjdd/image/upload/c_pad,w_800,h_800,b_white,f_jpg/v1793019977/pashora-shop/eck8mo5vc81dfqznkqxt.jpg";
const brand = "Pashora";
const product_type = "Phones & Gadgets";
const google_product_category = "Electronics > Audio > Audio Components > Headphones & Headsets";
const age_group = "adult";
const gender = "unisex";
const item_group_id = "cmvfphggv0002pwgexx0ng75a";
const custom_label_0 = "Hot";

// USD version
const rowUSD = [
    escapeCsv(sku_id),
    escapeCsv(title),
    escapeCsv(description),
    escapeCsv(availability),
    escapeCsv(condition),
    escapeCsv("18.77 USD"),
    escapeCsv("13.52 USD"),
    escapeCsv(link),
    escapeCsv(image_link),
    escapeCsv(additional_image_link),
    escapeCsv(brand),
    escapeCsv(product_type),
    escapeCsv(google_product_category),
    escapeCsv(age_group),
    escapeCsv(gender),
    escapeCsv(item_group_id),
    escapeCsv(custom_label_0)
];

// BDT version
const rowBDT = [
    escapeCsv(sku_id),
    escapeCsv(title),
    escapeCsv(description),
    escapeCsv(availability),
    escapeCsv(condition),
    escapeCsv("2290.00 BDT"),
    escapeCsv("1650.00 BDT"),
    escapeCsv(link),
    escapeCsv(image_link),
    escapeCsv(additional_image_link),
    escapeCsv(brand),
    escapeCsv(product_type),
    escapeCsv(google_product_category),
    escapeCsv(age_group),
    escapeCsv(gender),
    escapeCsv(item_group_id),
    escapeCsv(custom_label_0)
];

const csvUSD = headers.join(",") + "\r\n" + rowUSD.join(",");
const csvBDT = headers.join(",") + "\r\n" + rowBDT.join(",");

fs.writeFileSync("e:/pashorashop.com/pashora_b72_earbuds_usd.csv", csvUSD, "utf8");
fs.writeFileSync("e:/pashorashop.com/pashora_b72_earbuds_bdt.csv", csvBDT, "utf8");

console.log("Single-product B72 catalogs created successfully!");
