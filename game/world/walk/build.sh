#!/bin/sh
# ./build.sh  (NM = a node_modules with three and esbuild) -> bundle.js, page.html (one file with everything in it)
cd "$(dirname "$0")"; NODE_PATH=$NM "$NM/.bin/esbuild" main.js --bundle --minify --outfile=bundle.js --log-level=warning && node -e '
const fs=require("fs"),A={},T={webp:"image/webp",json:"application/json",gz:"application/octet-stream"};for(const f of fs.readdirSync("assets"))A[f]="data:"+T[f.split(".").pop()]+";base64,"+fs.readFileSync("assets/"+f).toString("base64");
let h=fs.readFileSync("index.html","utf8");h=h.replace("<script src=\"bundle.js\"></script>",()=>"<script>window.__ASSETS="+JSON.stringify(A)+"</script><script>"+fs.readFileSync("bundle.js","utf8").replace(/<\/script/gi,"<\\/script")+"</script>");fs.writeFileSync("page.html",h);console.log("page",(h.length/1e6).toFixed(1),"MB")'
