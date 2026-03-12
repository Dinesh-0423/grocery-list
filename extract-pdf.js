import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
// pdf-parse library exports a default function
const pdf = require('pdf-parse');

const dataBuffer = fs.readFileSync('Grocery-List.pdf');

// Check if pdf is a function, otherwise it might be an object with .default
const parse = typeof pdf === 'function' ? pdf : pdf.default;

parse(dataBuffer).then(function (data) {
    const rawText = data.text;

    // Split by newlines and clean up
    const items = rawText.split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 2) // Ignore very short lines
        .filter(line => !line.match(/^\d+$/)) // Ignore page numbers
        .filter(line => !line.includes('www.')) // Ignore URLs if any
        .filter(line => !line.includes('.com'));

    // Remove duplicates and sort
    const uniqueItems = [...new Set(items)].sort();

    // Create data directory if it doesn't exist
    if (!fs.existsSync('src/data')) {
        fs.mkdirSync('src/data');
    }

    fs.writeFileSync('src/data/availableItems.json', JSON.stringify(uniqueItems, null, 2));
    console.log(`Successfully extracted ${uniqueItems.length} items to src/data/availableItems.json`);
}).catch(err => {
    console.error("Error parsing PDF:", err);
});
