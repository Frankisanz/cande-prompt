// remote.js - Double Screen Synchronization Channel using BroadcastChannel

class RemoteSync {
    constructor() {
        this.channelName = 'apex-prompt-sync';
        this.channel = new BroadcastChannel(this.channelName);
        this.listeners = [];

        this.channel.onmessage = (event) => {
            const { type, data } = event.data;
            this.listeners.forEach(callback => callback(type, data));
        };
    }

    /**
     * Send a synchronization command to all other connected screens
     * @param {string} type - Action type (e.g., 'PLAY', 'SPEED', 'EDIT', 'SCROLL')
     * @param {any} data - Associated state data
     */
    sendCommand(type, data) {
        try {
            this.channel.postMessage({ type, data });
        } catch (error) {
            console.error('RemoteSync sendCommand failed:', error);
        }
    }

    /**
     * Listen to synchronization commands from other screens
     * @param {function} callback - Receives (type, data)
     */
    addListener(callback) {
        if (typeof callback === 'function') {
            this.listeners.push(callback);
        }
    }

    /**
     * Close the connection channel
     */
    close() {
        this.channel.close();
    }
}

// Global single instance to import/use in both main app and remote panel
window.remoteSync = new RemoteSync();
