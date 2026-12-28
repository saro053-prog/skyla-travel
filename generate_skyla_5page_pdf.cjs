const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const htmlFile = path.resolve(__dirname, 'SKYLA_AI_TRAVELS_5Page_Architecture_Flowcharts.html');
const pdfFile = path.resolve(__dirname, 'SKYLA_AI_TRAVELS_5Page_Architecture_Flowcharts.pdf');

const fileUrl = 'file:///' + htmlFile.replace(/\\/g, '/');

const args = [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-pdf-header-footer',
  `--print-to-pdf=${pdfFile}`,
  fileUrl
];

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args);

chrome.stderr.on('data', (d) => console.log('stderr:', d.toString()));

chrome.on('close', (code) => {
  console.log('Chrome exited with code:', code);
  if (fs.existsSync(pdfFile)) {
    const stats = fs.statSync(pdfFile);
    console.log(`SUCCESS: ${pdfFile} (${stats.size} bytes)`);
  } else {
    console.error('ERROR: PDF not created');
  }
});
