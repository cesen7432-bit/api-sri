export class TTLCache {
    #store = new Map();
    #ttl;

    constructor(ttlMs) {
        this.#ttl = ttlMs;
        setInterval(() => this.#purgeExpired(), ttlMs).unref();
    }

    get(key) {
        const entry = this.#store.get(key);
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) {
            this.#store.delete(key);
            return null;
        }
        return entry.value;
    }

    set(key, value) {
        this.#store.set(key, { value, expiresAt: Date.now() + this.#ttl });
    }

    #purgeExpired() {
        const now = Date.now();
        for (const [key, entry] of this.#store) {
            if (now > entry.expiresAt) this.#store.delete(key);
        }
    }
}
