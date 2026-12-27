/**
 * Apply expiration dates to important data.
 *
 * @author Vicente G. (@SharkPool-SP)
 *
 * @version 2026.1.0.0
 */
class Expirable {
  /**
   * @typedef {Object} Options An object representing options for an Expirable instance.
   *
   * @property {Boolean} [setResetsTimer] If true, setting an Expirable value resets its timer
   * @property {() => *} [resetCallback] Function returning a fallback value when the requested value expires.
   */

  static validateExpiration(expirationTimeMs) {
    if (
      typeof expirationTimeMs !== "number" ||
      isNaN(expirationTimeMs) ||
      expirationTimeMs < 0
    ) {
      throw new RangeError(
        "Expiration time must be a non-negative real number.",
      );
    }
  }

  /**
   * Constructs an Expirable instance.
   *
   * @param {*} value Initial value
   * @param {Number} expirationTimeMs Time in milliseconds until the value expires
   * @param {Options} [options] Optional setup options for the instance.
   */
  constructor(value, expirationTimeMs, options = {}) {
    Expirable.validateExpiration(expirationTimeMs);

    this.value = value;
    this.expireOffset = expirationTimeMs;
    this.expires = performance.now() + this.expireOffset;

    this._resetPromise = null;
    this._generation = 0;
    this._expired = false;
    this._setResetsTimer = options.setResetsTimer ?? false;
    this._reset = options.resetCallback ?? (() => null);
  }

  /**
   * Sets the value of the instance.
   *
   * @param {*} newValue The new value of the instance.
   */
  set(newValue) {
    this.value = newValue;
    this._generation++;
    this._resetPromise = null;

    if (this._setResetsTimer) {
      this.expires = performance.now() + this.expireOffset;
      this._expired = false;
    }
  }

  /**
   * Sets the expiration time of the instance.
   *
   * @param {Number} expirationTimeMs The new time in milliseconds until the value expires
   */
  setExpiration(expirationTimeMs) {
    Expirable.validateExpiration(expirationTimeMs);

    this.expireOffset = expirationTimeMs;
    this.expires = performance.now() + this.expireOffset;

    this._expired = false;
    this._generation++;
    this._resetPromise = null;
  }

  /**
   * Returns whether the value has expired or not.
   *
   * @returns true if expired
   */
  expired() {
    return this._expired || performance.now() >= this.expires;
  }

  /**
   * Returns the remaining time before the value expires.
   *
   * @returns A number
   */
  remaining() {
    return Math.max(0, this.expires - performance.now());
  }

  /**
   * Gets the value of the instance.
   *
   * @returns {*} if expired, null or 'options.resetCallback' else the stored value
   */
  get() {
    if (!this._expired && this.expired()) {
      this.value = this._reset();
      this._expired = true;
    }

    return this.value;
  }

  /**
   * Gets the value of the instance, asynchronously.
   *
   * @returns {Promise<*>} if expired, null or 'options.resetCallback' else the stored value
   */
  async getAsync() {
    if (this._resetPromise) return this._resetPromise;

    if (!this.expired()) return this.value;

    this._expired = true;

    const generation = this._generation;

    let pending;
    pending = (async () => {
      try {
        const newValue = await Promise.resolve().then(() => this._reset());

        // Prevent outdated requests from overwriting newer values.
        if (generation === this._generation) {
          this.value = newValue;
          this.expires = performance.now() + this.expireOffset;
          this._expired = false;
        }

        return this.value;
      } catch (error) {
        if (generation === this._generation) this._expired = false;
        throw error;
      } finally {
        if (this._resetPromise === pending) this._resetPromise = null;
      }
    })();

    this._resetPromise = pending;

    return pending;
  }
}

export { Expirable };
