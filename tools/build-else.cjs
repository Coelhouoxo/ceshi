// npm install --prefix /tmp/else-build react@18.3.1 react-dom@18.3.1 @babel/core@7 @babel/preset-react@7 tailwindcss@3.4.17
// node tools/build-else.cjs /tmp/else-build/node_modules
const fs = require('node:fs'), path = require('node:path'), {createRequire} = require('node:module');
const requireBuild = createRequire(path.resolve(process.argv[2] || '/tmp/else-build/node_modules', '../package.json'));
const babel = requireBuild('@babel/core');
const root = path.resolve(__dirname, '..');
const source = path.join(root,'else/source.jsx');
const result = babel.transformFileSync(source,{presets:[[requireBuild.resolve('@babel/preset-react'),{runtime:'classic'}]],comments:false,compact:true});
fs.writeFileSync(path.join(root,'else/app.js'),result.code);
for(const [name,file] of [['react','react.production.min.js'],['react-dom','react-dom.production.min.js']]){
 const dir=path.dirname(requireBuild.resolve(name+'/package.json'));
 fs.copyFileSync(path.join(dir,'umd',file),path.join(root,'else/vendor',file));
 fs.copyFileSync(path.join(dir,'LICENSE'),path.join(root,'else/vendor',name+'.LICENSE'));
}
const tailwind=requireBuild('tailwindcss'),postcss=requireBuild('postcss');
postcss([tailwind({content:[source],theme:{extend:{height:{'screen-dvh':'100dvh'},minHeight:{'screen-dvh':'100dvh'},maxHeight:{'screen-dvh':'100dvh'}}}})])
.process('@tailwind base;\n@tailwind components;\n@tailwind utilities;',{from:undefined}).then(result=>fs.writeFileSync(path.join(root,'else/app.css'),result.css));
