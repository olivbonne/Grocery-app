require('./_audit.js')(5).catch(e=>console.log('FAIL audit '+e.message));
