import 'dotenv/config'
import { writeFile } from 'node:fs/promises';

const apiKey = process.env.API_KEY_511;
const url = new URL('http://api.511.org/transit/StopMonitoring');
const agency = 'SF';
const stopCode = '17638'; //Ocean and Otsego
const format = 'json';

if(!apiKey){
    throw new Error("API_KEY_511 is missing from server/.env");
}
url.searchParams.set('api_key', apiKey);
url.searchParams.set('agency', agency);
url.searchParams.set('stopCode', stopCode);
url.searchParams.set('format', format);

const results = await fetch(url);

if(!results.ok){
    throw new Error("error fetching URL: " + results.status);
}

const text = await results.text();
const cleanedText = text.replace(/^\uFEFF/, '');

await writeFile('sample.json', cleanedText);