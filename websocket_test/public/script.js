document.addEventListener('DOMContentLoaded', () => {
    // --- Helper Functions ---
    const log = (elementId, message, type = 'info') => {
        const container = document.getElementById(elementId);
        const placeholder = container.querySelector('.log-placeholder');
        if (placeholder) {
            placeholder.remove();
        }

        const entry = document.createElement('div');
        entry.className = 'log-entry';
        const time = new Date().toLocaleTimeString();
        entry.innerHTML = `<span class="log-time">[${time}]</span> ${message}`;

        container.appendChild(entry);
        container.scrollTop = container.scrollHeight;
    };

    const setStatus = (elementId, active) => {
        const indicator = document.getElementById(elementId);
        if (active) {
            indicator.classList.add('active');
        } else {
            indicator.classList.remove('active');
        }
    };

    // --- Polling Logic ---
    let pollingInterval = null;
    const startPollingBtn = document.getElementById('start-polling');
    const stopPollingBtn = document.getElementById('stop-polling');

    startPollingBtn.addEventListener('click', () => {
        startPollingBtn.disabled = true;
        stopPollingBtn.disabled = false;
        setStatus('polling-status', true);
        log('polling-log', 'Polling started');

        const poll = async () => {
            try {
                const response = await fetch('/polling');
                const data = await response.json();
                log('polling-log', `Received: ${data.message} (Count: ${data.count})`);
            } catch (error) {
                log('polling-log', `Error: ${error.message}`);
            }
        };

        poll(); // Initial call
        pollingInterval = setInterval(poll, 2000);
    });

    stopPollingBtn.addEventListener('click', () => {
        clearInterval(pollingInterval);
        startPollingBtn.disabled = false;
        stopPollingBtn.disabled = true;
        setStatus('polling-status', false);
        log('polling-log', 'Polling stopped');
    });

    // --- WebSocket Logic ---
    let socket = null;
    const wsConnectBtn = document.getElementById('ws-connect');
    const wsDisconnectBtn = document.getElementById('ws-disconnect');
    const wsInput = document.getElementById('ws-input');
    const wsSendBtn = document.getElementById('ws-send');

    wsConnectBtn.addEventListener('click', () => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;

        socket = new WebSocket(wsUrl);

        socket.onopen = () => {
            wsConnectBtn.disabled = true;
            wsDisconnectBtn.disabled = false;
            wsInput.disabled = false;
            wsSendBtn.disabled = false;
            setStatus('ws-status', true);
            log('ws-log', 'WebSocket connected');
        };

        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            log('ws-log', `Received: ${data.message}`);
        };

        socket.onclose = () => {
            wsConnectBtn.disabled = false;
            wsDisconnectBtn.disabled = true;
            wsInput.disabled = true;
            wsSendBtn.disabled = true;
            setStatus('ws-status', false);
            log('ws-log', 'WebSocket disconnected');
            socket = null;
        };

        socket.onerror = (error) => {
            log('ws-log', 'WebSocket error occurred');
            console.error('WebSocket error:', error);
        };
    });

    wsDisconnectBtn.addEventListener('click', () => {
        if (socket) {
            socket.close();
        }
    });

    wsSendBtn.addEventListener('click', () => {
        const message = wsInput.value;
        if (message && socket && socket.readyState === WebSocket.OPEN) {
            socket.send(message);
            log('ws-log', `Sent: ${message}`);
            wsInput.value = '';
        }
    });

    wsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            wsSendBtn.click();
        }
    });

    // --- SSE Logic ---
    let eventSource = null;
    const startSseBtn = document.getElementById('start-sse');
    const stopSseBtn = document.getElementById('stop-sse');

    startSseBtn.addEventListener('click', () => {
        startSseBtn.disabled = true;
        stopSseBtn.disabled = false;
        setStatus('sse-status', true);
        log('sse-log', 'SSE connection starting...');

        eventSource = new EventSource('/sse');

        eventSource.onopen = () => {
            log('sse-log', 'SSE connected');
        };

        eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);
            log('sse-log', `Received: ${data.message}`);
        };

        eventSource.onerror = (error) => {
            log('sse-log', 'SSE error or connection closed');
            eventSource.close();
            startSseBtn.disabled = false;
            stopSseBtn.disabled = true;
            setStatus('sse-status', false);
        };
    });

    stopSseBtn.addEventListener('click', () => {
        if (eventSource) {
            eventSource.close();
            eventSource = null;
        }
        startSseBtn.disabled = false;
        stopSseBtn.disabled = true;
        setStatus('sse-status', false);
        log('sse-log', 'SSE stopped');
    });
});
