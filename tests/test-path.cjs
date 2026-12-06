const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const directory=path.resolve(process.env.DEKA_TEST_OUTPUT||path.join(os.tmpdir(),'deka-wallprint-tests'));fs.mkdirSync(directory,{recursive:true});
module.exports=name=>path.join(directory,name);
