require('./_audit.js')(1).catch(e=>console.log('FAIL audit '+e.message));
