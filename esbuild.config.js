const esbuild = require('esbuild');
const fs = require('fs-extra');
const path = require('path');

const outdir = 'dist';

async function build() {
  // Clean the output directory
  await fs.emptyDir(outdir);

  // Create dist/index.html. This is a simplified version for the desktop app.
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tim's Ludo</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@700;900&display=swap" rel="stylesheet">
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif; }
    .ludo-board-grid {
      display: grid;
      grid-template-columns: repeat(15, minmax(0, 1fr));
      grid-template-rows: repeat(15, minmax(0, 1fr));
      width: 750px; /* Increased size */
      height: 750px; /* Increased size */
      border: 2px solid #374151; /* gray-700 */
      position: relative;
    }
    .board-cell {
      border: 1px solid #d1d5db; /* gray-300 */
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative; /* For absolute positioning of tokens if needed */
      font-size: 0.7rem; /* Smaller text for cell numbers */
      overflow: hidden;
    }
    .token-container {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
    }
    .token {
      width: 60%; /* Relative to parent cell's flex item for token */
      height: 60%;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      color: white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      margin: 1px; /* Small margin if multiple tokens */
      flex-shrink: 0;
    }
    /* Specific token sizes for multiple tokens in a cell */
    .token-multiple-2 { width: 45%; height: 45%; }
    .token-multiple-3 { width: 40%; height: 40%; }
    .token-multiple-4 { width: 35%; height: 35%; }

    .safe-star::after {
      content: '★';
      position: absolute;
      font-size: 1.5em; /* Larger star */
      color: #fbbf24; /* amber-400 */
      opacity: 0.7;
    }
    .title-font {
      font-family: 'Nunito', sans-serif;
    }
  </style>
</head>
<body>
  <noscript>You need to enable JavaScript to run this app.</noscript>
  <div id="root"></div>
  <script src="./index.js" defer></script>
</body>
</html>`;
  await fs.writeFile(path.join(outdir, 'index.html'), htmlContent);

  // Run esbuild to bundle the application
  try {
    await esbuild.build({
      entryPoints: ['index.tsx'],
      bundle: true,
      outfile: path.join(outdir, 'index.js'),
      sourcemap: 'inline',
      platform: 'browser',
      target: 'chrome100', 
      jsx: 'automatic',
      loader: { '.ts': 'tsx', '.tsx': 'tsx' },
      define: {
          'process.env.NODE_ENV': '"production"'
      }
    });
    console.log('Build finished successfully.');
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

build();
