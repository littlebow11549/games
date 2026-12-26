// Run after npm install gltf-validator@2.0.0-dev.3.10, node validate.cjs path/to/*.glb
const validator = require('gltf-validator'), fs = require('fs'), path = require('path');
(async function(){
 let fail = false;
 for (const fn of process.argv.slice(2)) {
  const bytes = fs.readFileSync(fn);
  const sha256 = require("crypto").createHash("sha256").update(bytes).digest("hex");
  let report = await validator.validateBytes(new Uint8Array(bytes),{uri:path.basename(fn),maxIssues:0});
  let {numErrors,numWarnings,numInfos,numHints,messages}=report.issues;
  let codes={};
  for(let m of messages){if(!codes[m.code]) codes[m.code]={count:0,sample:m}; codes[m.code].count++}
  console.log(JSON.stringify({asset:path.basename(fn),sha256,version:report.validatorVersion,numErrors,numWarnings,numInfos,numHints,codes}));
  fail ||= numErrors>0;
 }
 process.exitCode = fail?1:0;
})();
