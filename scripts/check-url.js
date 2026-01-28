const https = require('https');

const url = 'https://flight-finder-jjrqfdr34-boones-projects-4080c510.vercel.app';

console.log(`Checking ${url}...`);

https.get(url, (res) => {
    console.log('statusCode:', res.statusCode);

    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });

    res.on('end', () => {
        console.log('Body length:', data.length);
        if (res.statusCode === 200) {
            console.log('✅ SUCCESS - Page is loading correctly!');
            console.log('Title check:', data.includes('FlightFinder') ? '✅ FlightFinder found in HTML' : '❌ FlightFinder NOT found');
        } else {
            console.log('❌ ERROR - Got status code:', res.statusCode);
            console.log('Body preview:', data.substring(0, 200));
        }
    });

}).on('error', (e) => {
    console.error('❌ Request failed:', e);
});
