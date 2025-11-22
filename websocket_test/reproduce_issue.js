const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:3000/stomp');

ws.on('open', () => {
    console.log('Connected');
    ws.send('CONNECT\naccept-version:1.2\n\n\0');
});

ws.on('message', (data) => {
    const msg = data.toString();
    console.log('Received:\n' + msg);

    if (msg.startsWith('CONNECTED')) {
        console.log('Sending SUBSCRIBE...');
        ws.send('SUBSCRIBE\ndestination:/topic/test\nid:sub-0\n\n\0');

        setTimeout(() => {
            console.log('Sending SEND...');
            ws.send('SEND\ndestination:/topic/test\n\nHello\0');
        }, 500);
    } else if (msg.startsWith('MESSAGE')) {
        if (msg.includes('subscription:sub-0')) {
            console.log('SUCCESS: subscription header found');
            process.exit(0);
        } else {
            console.log('FAILURE: subscription header missing');
            process.exit(1);
        }
    }
});

ws.on('error', (err) => {
    console.error('Error:', err);
    process.exit(1);
});
