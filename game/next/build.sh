#!/bin/sh
# Bundles src/ into bundle.js. Needs: npm i three postprocessing n8ao esbuild (NM = that node_modules folder)
cd "$(dirname "$0")" && NODE_PATH="$NM" "$NM/.bin/esbuild" src/main.js --bundle --minify --format=iife --outfile=bundle.js --log-level=warning
