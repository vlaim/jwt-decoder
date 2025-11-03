class ThemeManager {
    constructor(storageManager) {
        this.storageManager = storageManager;
        this.themeToggle = null;
        this.currentTheme = 'dark';
    }

    init() {
        this.themeToggle = document.getElementById('themeToggle');
        if (!this.themeToggle) {
            return;
        }

        const savedTheme = this.storageManager.getTheme();
        this.setTheme(savedTheme);
    }

    setTheme(theme) {
        if (!theme || (theme !== 'light' && theme !== 'dark')) {
            theme = 'dark';
        }

        this.currentTheme = theme;

        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
            if (this.themeToggle) {
                this.themeToggle.textContent = '☀️';
            }
        } else {
            document.documentElement.removeAttribute('data-theme');
            if (this.themeToggle) {
                this.themeToggle.textContent = '🌙';
            }
        }

        this.storageManager.saveTheme(theme);
    }

    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
    }

    getCurrentTheme() {
        return this.currentTheme;
    }
}

class JWTDecoder {
    constructor() {
        this.defaultToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    }

    base64UrlDecode(str) {
        if (!str || typeof str !== 'string') {
            throw new Error('Invalid base64 string');
        }

        str = str.replace(/-/g, '+').replace(/_/g, '/');
        
        while (str.length % 4) {
            str += '=';
        }
        
        try {
            return atob(str);
        } catch (e) {
            throw new Error('Invalid base64 encoding');
        }
    }

    decode(token) {
        if (!token || typeof token !== 'string') {
            throw new Error('Token is required and must be a string');
        }

        const trimmedToken = token.trim();
        if (!trimmedToken) {
            throw new Error('Token cannot be empty');
        }

        const parts = trimmedToken.split('.');
        
        if (parts.length !== 3) {
            throw new Error('Invalid JWT format. JWT must have 3 parts separated by dots.');
        }

        const [headerB64, payloadB64, signature] = parts;

        try {
            const headerJson = this.base64UrlDecode(headerB64);
            const payloadJson = this.base64UrlDecode(payloadB64);

            const header = JSON.parse(headerJson);
            const payload = JSON.parse(payloadJson);

            return {
                header,
                payload,
                signature,
                headerRaw: headerJson,
                payloadRaw: payloadJson
            };
        } catch (e) {
            if (e.message.includes('base64')) {
                throw new Error('Invalid base64 encoding in token');
            } else if (e.message.includes('JSON')) {
                throw new Error('Invalid JSON in token header or payload');
            } else {
                throw e;
            }
        }
    }

    formatJSON(obj) {
        if (!obj) {
            return '';
        }
        
        try {
            return JSON.stringify(obj, null, 2);
        } catch (e) {
            return 'Error formatting JSON';
        }
    }

    formatJSONWithTimestamps(obj) {
        if (!obj) {
            return '';
        }
        
        try {
            const jsonString = JSON.stringify(obj, null, 2);
            return this.addTimestampTooltips(jsonString, obj);
        } catch (e) {
            return 'Error formatting JSON';
        }
    }

    addTimestampTooltips(jsonString, obj) {
        const timestampFields = ['iat', 'exp', 'nbf', 'timestamp', 'created', 'updated', 'issued_at', 'expires_at'];
        let result = jsonString;
        
        for (const [key, value] of Object.entries(obj)) {
            if (timestampFields.includes(key) && typeof value === 'number' && value > 0) {
                const date = new Date(value * 1000);
                const localTime = date.toLocaleDateString('sv-SE') + ' ' + 
                                date.toLocaleTimeString('en-US', { hour12: false }) + ' ' +
                                date.toLocaleDateString('en', { timeZoneName: 'short' }).split(', ')[1];
                const quotedKey = `"${key}"`;
                const valueRegex = new RegExp(`(${quotedKey}:\\s*)(${value})`, 'g');
                result = result.replace(valueRegex, `$1<span class="timestamp-value" data-tooltip="${localTime}">$2</span>`);
            }
        }
        
        return result;
    }

    getDefaultToken() {
        return this.defaultToken;
    }
}

class UIManager {
    constructor(jwtDecoder) {
        this.jwtDecoder = jwtDecoder;
        this.elements = {
            output: null,
            errorMessage: null,
            tokenInput: null
        };
    }

    init() {
        this.elements.output = document.getElementById('decodedOutput');
        this.elements.errorMessage = document.getElementById('errorMessage');
        this.elements.tokenInput = document.getElementById('tokenInput');
    }

    displayDecoded(decoded) {
        if (!this.elements.output || !decoded) {
            return;
        }

        const headerContent = this.jwtDecoder.formatJSON(decoded.header);
        const payloadContent = this.jwtDecoder.formatJSONWithTimestamps(decoded.payload);
        const signature = decoded.signature || '';

        this.elements.output.innerHTML = `
            <div class="decode-parts">
                <div class="token-part header">
                    <div class="part-label">HEADER</div>
                    <div class="part-content">${headerContent}</div>
                </div>
                
                <div class="token-part payload">
                    <div class="part-label">PAYLOAD</div>
                    <div class="part-content">${payloadContent}</div>
                </div>
                
                <div class="token-part signature">
                    <div class="part-label">SIGNATURE</div>
                    <div class="part-content">${signature}</div>
                </div>
            </div>
        `;
    }

    showError(message) {
        if (!this.elements.errorMessage || !this.elements.tokenInput) {
            return;
        }

        if (!message) {
            this.clearError();
            return;
        }

        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.style.display = 'block';
        this.elements.tokenInput.classList.add('error');
    }

    clearError() {
        if (this.elements.errorMessage) {
            this.elements.errorMessage.style.display = 'none';
        }
        
        if (this.elements.tokenInput) {
            this.elements.tokenInput.classList.remove('error');
        }
    }

    clearOutput() {
        if (!this.elements.output) {
            return;
        }

        this.elements.output.innerHTML = `
            <div class="info-message">
                Enter a JWT token on the left to see its decoded contents here
            </div>
        `;
    }

    getTokenInputValue() {
        if (!this.elements.tokenInput) {
            return '';
        }
        return this.elements.tokenInput.value || '';
    }

    setTokenInputValue(value) {
        if (!this.elements.tokenInput) {
            return;
        }
        this.elements.tokenInput.value = value || '';
    }
}

class StorageManager {
    constructor() {
        this.keys = {
            theme: 'theme',
            jwtToken: 'jwtToken'
        };
    }

    saveTheme(theme) {
        if (!theme || (theme !== 'light' && theme !== 'dark')) {
            return;
        }
        
        try {
            localStorage.setItem(this.keys.theme, theme);
        } catch (e) {
            console.warn('Failed to save theme to localStorage:', e);
        }
    }

    getTheme() {
        try {
            return localStorage.getItem(this.keys.theme) || 'dark';
        } catch (e) {
            console.warn('Failed to load theme from localStorage:', e);
            return 'dark';
        }
    }

    saveToken(token) {
        if (!token) {
            this.removeToken();
            return;
        }

        const trimmedToken = token.trim();
        if (!trimmedToken) {
            this.removeToken();
            return;
        }

        try {
            localStorage.setItem(this.keys.jwtToken, trimmedToken);
        } catch (e) {
            console.warn('Failed to save token to localStorage:', e);
        }
    }

    getToken() {
        try {
            return localStorage.getItem(this.keys.jwtToken) || '';
        } catch (e) {
            console.warn('Failed to load token from localStorage:', e);
            return '';
        }
    }

    removeToken() {
        try {
            localStorage.removeItem(this.keys.jwtToken);
        } catch (e) {
            console.warn('Failed to remove token from localStorage:', e);
        }
    }

    clear() {
        try {
            Object.values(this.keys).forEach(key => {
                localStorage.removeItem(key);
            });
        } catch (e) {
            console.warn('Failed to clear localStorage:', e);
        }
    }
}

class App {
    constructor() {
        this.storageManager = new StorageManager();
        this.jwtDecoder = new JWTDecoder();
        this.themeManager = new ThemeManager(this.storageManager);
        this.uiManager = new UIManager(this.jwtDecoder);
    }

    init() {
        this.uiManager.init();
        this.themeManager.init();
        this.setupEventListeners();
        this.loadInitialToken();
    }

    setupEventListeners() {
        const tokenInput = document.getElementById('tokenInput');
        const themeToggle = document.getElementById('themeToggle');

        if (tokenInput) {
            tokenInput.addEventListener('input', () => this.handleTokenInput());
        }

        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.handleThemeToggle());
        }
    }

    handleTokenInput() {
        const token = this.uiManager.getTokenInputValue();
        const trimmedToken = token.trim();
        
        this.storageManager.saveToken(trimmedToken);
        this.uiManager.clearError();
        
        if (!trimmedToken) {
            this.uiManager.clearOutput();
            return;
        }

        try {
            const decoded = this.jwtDecoder.decode(trimmedToken);
            this.uiManager.displayDecoded(decoded);
        } catch (error) {
            this.uiManager.showError(error.message);
            this.uiManager.clearOutput();
        }
    }

    handleThemeToggle() {
        this.themeManager.toggleTheme();
    }

    loadInitialToken() {
        const savedToken = this.storageManager.getToken();
        const tokenToLoad = savedToken || this.jwtDecoder.getDefaultToken();
        
        this.uiManager.setTokenInputValue(tokenToLoad);
        this.handleTokenInput();
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    const app = new App();
    app.init();
});