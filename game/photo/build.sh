#!/bin/sh
# NM=<node_modules with three and esbuild> ./build.sh  ->  page.html, one file with everything in it
cd "$(dirname "$0")" && NODE_PATH="$NM" "$NM/.bin/esbuild" main.js --bundle --minify --format=iife --outfile=bundle.js --log-level=warning && node -e '
const fs=require("fs"),A={};for(const s of fs.readdirSync("scenes"))for(const f of ["m.json","front.webp","back.webp","fd.webp","bd.webp"]){const b=fs.readFileSync("scenes/"+s+"/"+f);A[s+"/"+f]=f==="m.json"?JSON.parse(b):"data:image/webp;base64,"+b.toString("base64");}
fs.writeFileSync("page.html",fs.readFileSync("index.html","utf8").replace("<script src=\"bundle.js\"></script>",()=>"<script>window.ASSETS="+JSON.stringify(A)+"</script><script>"+fs.readFileSync("bundle.js","utf8").replace(/<\/script/g,"<\\/script")+"</script>"));console.log(fs.statSync("page.html").size)'
