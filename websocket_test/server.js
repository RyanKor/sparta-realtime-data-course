const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// --- Polling Endpoint ---
let pollingCounter = 0;
app.get('/polling', (req, res) => {
    pollingCounter++;
    res.json({
        type: 'polling',
        time: new Date().toLocaleTimeString(),
        count: pollingCounter,
        message: `Polling request #${pollingCounter} received`
    });
});

// --- SSE Endpoint ---
app.get('/sse', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (data) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const intervalId = setInterval(() => {
        sendEvent({
            type: 'sse',
            time: new Date().toLocaleTimeString(),
            message: 'Server Sent Event update'
        });
    }, 2000);

    req.on('close', () => {
        clearInterval(intervalId);
        res.end();
    });
});

// --- WebSocket Server ---
wss.on('connection', (ws) => {
    console.log('New WebSocket connection');

    ws.send(JSON.stringify({
        type: 'websocket',
        time: new Date().toLocaleTimeString(),
        message: 'Connected to WebSocket server'
    }));

    const intervalId = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'websocket',
                time: new Date().toLocaleTimeString(),
                message: 'Periodic WebSocket update'
            }));
        }
    }, 2000);

    ws.on('message', (message) => {
        console.log(`Received: ${message}`);
        // Echo back
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'websocket',
                time: new Date().toLocaleTimeString(),
                message: `Echo: ${message}`
            }));
        }
    });

    ws.on('close', () => {
        console.log('WebSocket disconnected');
        clearInterval(intervalId);
    });
});

// --- STOMP Server (Simple Implementation) ---
const stompWss = new WebSocket.Server({ noServer: true });

const subscriptions = new Map(); // Destination -> Set of { ws, id }

stompWss.on('connection', (ws) => {
    console.log('New STOMP connection');

    ws.on('message', (message) => {
        const msg = message.toString();
        const lines = msg.split('\n');
        const command = lines[0].trim();
        const headers = {};
        let body = '';

        let i = 1;
        for (; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line === '') break; // End of headers
            const [key, value] = line.split(':');
            if (key && value) {
                headers[key.trim()] = value.trim();
            }
        }
        body = lines.slice(i + 1).join('\n').replace(/\0$/, '');

        console.log(`STOMP Command: ${command}`);

        if (command === 'CONNECT') {
            ws.send(`CONNECTED\nversion:1.2\n\n\0`);
        } else if (command === 'SUBSCRIBE') {
            const destination = headers['destination'];
            const id = headers['id'];
            if (destination && id) {
                if (!subscriptions.has(destination)) {
                    subscriptions.set(destination, new Set());
                }
                subscriptions.get(destination).add({ ws, id });
                console.log(`Subscribed to ${destination} with id ${id}`);
            }
        } else if (command === 'SEND') {
            const destination = headers['destination'];
            if (destination && subscriptions.has(destination)) {
                const subscribers = subscriptions.get(destination);
                const messageId = Date.now();
                subscribers.forEach(sub => {
                    if (sub.ws.readyState === WebSocket.OPEN) {
                        const response = `MESSAGE\ndestination:${destination}\nmessage-id:${messageId}\nsubscription:${sub.id}\n\n${body}\0`;
                        sub.ws.send(response);
                    }
                });
            }
        } else if (command === 'DISCONNECT') {
            ws.close();
        }
    });

    ws.on('close', () => {
        console.log('STOMP disconnected');
        // Remove from subscriptions
        subscriptions.forEach((subscribers) => {
            for (const sub of subscribers) {
                if (sub.ws === ws) {
                    subscribers.delete(sub);
                }
            }
        });
    });
});

server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url, `http://${request.headers.host}`).pathname;

    if (pathname === '/stomp') {
        stompWss.handleUpgrade(request, socket, head, (ws) => {
            stompWss.emit('connection', ws, request);
        });
    } else if (pathname === '/' || pathname === '/ws') { // Default WS path
        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
        });
    } else {
        socket.destroy();
    }
});

// Note: We removed the automatic upgrade from the original wss to handle multiple paths manually above.
// However, the original code used `new WebSocket.Server({ server })` which handles upgrade automatically.
// To avoid conflict, we should detach the original wss from the server auto-upgrade or handle all in one place.
// Since the original code did `const wss = new WebSocket.Server({ server });`, it attaches a listener.
// To support two paths, it's cleaner to pass `noServer: true` to both and handle upgrade manually.
// BUT, to minimize disruption to existing code, I will leave the original wss as is (it catches all upgrades by default if not careful),
// OR I can modify the original wss instantiation.
// Let's modify the original wss instantiation to be `noServer: true` as well.

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
